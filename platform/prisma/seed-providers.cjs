const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient();

const providers = [
  {
    key: "dreamina",
    displayName: "Dreamina / Seedance",
    priority: 10,
    models: [
      { modelKey: process.env.BYTEPLUS_SEEDANCE_MODEL || "dreamina-seedance-2-6-261215", displayName: "Seedance 2.6", supportsTextToVideo: true, supportsImageToVideo: false }
    ]
  },
  {
    key: "viggle",
    displayName: "Viggle",
    priority: 20,
    models: [
      { modelKey: "viggle-h3", displayName: "Viggle H3", supportsTextToVideo: true, supportsImageToVideo: false }
    ]
  },
  {
    key: "google-omni",
    displayName: "Google Omni",
    priority: 30,
    models: [
      { modelKey: "gemini-omni-1.2-flash", displayName: "Gemini Omni 1.2 Flash", supportsTextToVideo: true, supportsImageToVideo: false }
    ]
  },
  {
    key: "magic-hour",
    displayName: "Magic Hour",
    priority: 40,
    models: [
      { modelKey: "ltx-2.5", displayName: "LTX 2.5", supportsTextToVideo: true, supportsImageToVideo: false }
    ]
  }
];

async function main() {
  for (const item of providers) {
    const provider = await prisma.provider.upsert({
      where: { key: item.key },
      update: { displayName: item.displayName, priority: item.priority },
      create: { key: item.key, displayName: item.displayName, priority: item.priority, enabled: true }
    });

    for (const model of item.models) {
      await prisma.providerModel.upsert({
        where: { providerId_modelKey: { providerId: provider.id, modelKey: model.modelKey } },
        update: {
          displayName: model.displayName,
          supportsTextToVideo: model.supportsTextToVideo,
          supportsImageToVideo: model.supportsImageToVideo
        },
        create: {
          providerId: provider.id,
          modelKey: model.modelKey,
          displayName: model.displayName,
          supportsTextToVideo: model.supportsTextToVideo,
          supportsImageToVideo: model.supportsImageToVideo,
          enabled: true
        }
      });
    }
  }

  console.log("Fournisseurs et modèles de génération initialisés. Aucun tarif n'a été créé.");
}

main()
  .catch((error) => {
    console.error("Échec de l'initialisation des fournisseurs :", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
