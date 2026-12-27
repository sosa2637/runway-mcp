const crypto = require("node:crypto");

const PROTOCOL_VERSION = "2025-11-25";
const SERVER_INFO = { name: "runway-mcp", version: "1.2.0" };
const RUNWAY_API_BASE = "https://api.dev.runwayml.com";
const RUNWAY_API_VERSION = "2024-11-06";

function json(res, status, body) {
  res.statusCode = status;
  res.setHeader("Content-Type", "application/json; charset=utf-8");
  res.setHeader("Cache-Control", "no-store");
  res.end(JSON.stringify(body));
}

function isAuthorized(req) {
  const expected = process.env.MCP_AUTH_TOKEN;
  const header = req.headers.authorization || "";
  if (!expected || !header.startsWith("Bearer ")) return false;

  const supplied = Buffer.from(header.slice(7));
  const wanted = Buffer.from(expected);
  return supplied.length === wanted.length &&
    crypto.timingSafeEqual(supplied, wanted);
}

function rpc(id, result) {
  return { jsonrpc: "2.0", id, result };
}

function rpcError(id, code, message) {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

function safeRunwayError(status, data) {
  const message = String(
    data?.error?.message ||
    data?.error ||
    data?.message ||
    data?.detail ||
    "Runway API request failed."
  );

  if (status === 401 || status === 403) {
    return "Runway rejected the API credentials or permissions (HTTP " + status + "). Check RUNWAY_API_KEY in Vercel.";
  }
  if (status === 402 || /credits|insufficient/i.test(message)) {
    return "Runway account has insufficient credits. No generation was started.";
  }
  if (status === 404) {
    return "Runway task or endpoint was not found (HTTP 404). Verify the task ID.";
  }
  if (status === 429) {
    return "Runway rate limit reached (HTTP 429). Retry later.";
  }
  return "Runway API error (HTTP " + status + "): " + message.slice(0, 700);
}

async function runwayRequest(path, options = {}) {
  const key = process.env.RUNWAY_API_KEY;
  if (!key) {
    const error = new Error("RUNWAY_API_KEY is not configured on the server.");
    error.status = 500;
    throw error;
  }

  let response;
  try {
    response = await fetch(RUNWAY_API_BASE + path, {
      ...options,
      headers: {
        Authorization: "Bearer " + key,
        "X-Runway-Version": RUNWAY_API_VERSION,
        "Content-Type": "application/json",
        ...(options.headers || {})
      }
    });
  } catch (cause) {
    const error = new Error("Could not reach the Runway API: " + cause.message);
    error.status = 502;
    throw error;
  }

  const text = await response.text();
  let data = {};
  try {
    data = text ? JSON.parse(text) : {};
  } catch {
    data = { message: text };
  }

  if (!response.ok) {
    const error = new Error(safeRunwayError(response.status, data));
    error.status = response.status;
    error.runway = data;
    throw error;
  }

  return data;
}

function toolError(error) {
  return {
    content: [{ type: "text", text: error.message || "Unexpected server error." }],
    isError: true
  };
}

function taskSummary(data, taskId) {
  const output = data?.output ?? data?.outputs ?? null;
  return {
    taskId: data?.id || taskId,
    status: data?.status || "unknown",
    createdAt: data?.createdAt || null,
    failure: data?.failure || data?.error || null,
    output,
    // Keep the original response available for troubleshooting and future fields.
    details: data
  };
}

async function callTool(name, args = {}) {
  if (name === "runway_generate_video") {
    const promptText = args.promptText;
    const model = args.model || "gen4.5";
    const ratio = args.ratio || "1280:720";
    const duration = args.duration ?? 5;

    if (typeof promptText !== "string" || promptText.trim().length < 1 || promptText.length > 1000) {
      return toolError(new Error("promptText is required and must contain 1 to 1000 characters."));
    }
    if (!["gen4.5", "veo3.1", "veo3.1_fast"].includes(model)) {
      return toolError(new Error("Unsupported model. Choose gen4.5, veo3.1, or veo3.1_fast."));
    }
    if (!["1280:720", "720:1280"].includes(ratio)) {
      return toolError(new Error("Unsupported ratio. Choose 1280:720 or 720:1280."));
    }
    if (![5, 10].includes(duration)) {
      return toolError(new Error("duration must be 5 or 10 seconds."));
    }

    try {
      const data = await runwayRequest("/v1/text_to_video", {
        method: "POST",
        body: JSON.stringify({
          model,
          promptText: promptText.trim(),
          ratio,
          duration
        })
      });

      return {
        content: [{
          type: "text",
          text: JSON.stringify({
            message: "Generation task submitted. Use runway_get_task to follow its status.",
            taskId: data.id || data.taskId || null,
            status: data.status || "submitted",
            details: data
          }, null, 2)
        }]
      };
    } catch (error) {
      return toolError(error);
    }
  }

  if (name === "runway_get_task") {
    const taskId = args.taskId;
    if (typeof taskId !== "string" || !taskId.trim()) {
      return toolError(new Error("taskId is required."));
    }
    if (taskId.length > 200 || /[/?#\s]/.test(taskId)) {
      return toolError(new Error("taskId format is invalid."));
    }

    try {
      const data = await runwayRequest("/v1/tasks/" + encodeURIComponent(taskId.trim()), {
        method: "GET"
      });
      return {
        content: [{ type: "text", text: JSON.stringify(taskSummary(data, taskId), null, 2) }]
      };
    } catch (error) {
      return toolError(error);
    }
  }

  return toolError(new Error("Unknown tool: " + name));
}

const TOOLS = [
  {
    name: "runway_generate_video",
    description: "Submit a text-to-video generation task to Runway. Returns a task ID; use runway_get_task to check progress and retrieve output.",
    inputSchema: {
      type: "object",
      properties: {
        promptText: { type: "string", minLength: 1, maxLength: 1000, description: "Describe the video to generate." },
        model: { type: "string", enum: ["gen4.5", "veo3.1", "veo3.1_fast"], default: "gen4.5" },
        ratio: { type: "string", enum: ["1280:720", "720:1280"], default: "1280:720" },
        duration: { type: "integer", enum: [5, 10], default: 5 }
      },
      required: ["promptText"],
      additionalProperties: false
    }
  },
  {
    name: "runway_get_task",
    description: "Retrieve the status and output details for a Runway generation task.",
    inputSchema: {
      type: "object",
      properties: {
        taskId: { type: "string", minLength: 1, description: "Runway task ID returned by runway_generate_video." }
      },
      required: ["taskId"],
      additionalProperties: false
    }
  }
];

module.exports = async function handler(req, res) {
  if (!isAuthorized(req)) {
    return json(res, 401, { error: "Unauthorized. Supply a valid Bearer token." });
  }

  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return json(res, 405, { error: "Method not allowed. Use POST." });
  }

  let body = req.body;
  if (typeof body === "string") {
    try { body = JSON.parse(body); } catch {
      return json(res, 400, rpcError(null, -32700, "Parse error"));
    }
  }
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return json(res, 400, rpcError(null, -32600, "Invalid Request"));
  }

  const id = body.id ?? null;
  const method = body.method;
  const params = body.params || {};

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return res.statusCode = 202, res.end();
  }
  if (method === "ping") {
    return json(res, 200, rpc(id, {}));
  }
  if (method === "initialize") {
    return json(res, 200, rpc(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: { listChanged: false } },
      serverInfo: SERVER_INFO,
      instructions: "Authenticated Runway video generation server. Generation consumes Runway credits; task lookups do not start generation."
    }));
  }
  if (method === "tools/list") {
    return json(res, 200, rpc(id, { tools: TOOLS }));
  }
  if (method === "tools/call") {
    if (!params || typeof params.name !== "string") {
      return json(res, 200, rpcError(id, -32602, "Invalid tools/call parameters"));
    }
    const result = await callTool(params.name, params.arguments || {});
    return json(res, 200, rpc(id, result));
  }

  return json(res, 200, rpcError(id, -32601, "Method not found: " + String(method)));
};
