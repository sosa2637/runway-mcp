import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/prisma";

export const auth = betterAuth({
  database: prismaAdapter(prisma, { provider: "postgresql" }),
  secret: process.env.BETTER_AUTH_SECRET,
  baseURL: process.env.NEXT_PUBLIC_APP_URL,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 10,
    autoSignIn: true
  },
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await prisma.$transaction(async (tx) => {
            const wallet = await tx.creditWallet.upsert({
              where: { userId: user.id },
              create: { userId: user.id },
              update: {},
              select: { id: true }
            });
            const entry = await tx.creditTransaction.createMany({
              data: [{
                walletId: wallet.id,
                type: "SIGNUP_BONUS",
                availableDelta: 10,
                reservedDelta: 0,
                description: "Bonus de bienvenue bêta",
                idempotencyKey: "signup-bonus:" + user.id,
                referenceType: "USER",
                referenceId: user.id
              }],
              skipDuplicates: true
            });
            if (entry.count === 1) {
              await tx.creditWallet.update({
                where: { id: wallet.id },
                data: { availableCredits: { increment: 10 } }
              });
            }
          });
        }
      }
    }
  },
  trustedOrigins: [
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"
  ]
});
