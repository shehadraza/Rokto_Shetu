import dns from "node:dns";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";

dns.setServers(["1.1.1.1", "1.0.0.1"]);

async function checkAdminCredential(): Promise<void> {
  try {
    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection is unavailable.");
    }

    const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (!email) {
      throw new Error("ADMIN_EMAIL is missing.");
    }

    const user = await db.collection("user").findOne({ email });

    if (!user) {
      console.log("Admin user not found.");
      return;
    }

    const userIds = [user._id];

    if (user.id) {
      userIds.push(user.id);
    }

    const stringIds = userIds.map((id) => String(id));

    const accounts = await db.collection("account")
      .find(
        {
          $or: [
            { userId: { $in: userIds } },
            { userId: { $in: stringIds } },
          ],
        },
        {
          projection: {
            userId: 1,
            providerId: 1,
            accountId: 1,
            password: 1,
          },
        },
      )
      .toArray();

    console.log("Admin user:", {
      email: user.email,
      role: user.role,
      status: user.status,
      mongoId: String(user._id),
      mongoIdType: user._id?.constructor?.name,
      customId: user.id ? String(user.id) : null,
      customIdType: user.id?.constructor?.name ?? null,
    });

    console.log(
      "Matching accounts:",
      accounts.map((account) => ({
        userId: String(account.userId),
        userIdType: account.userId?.constructor?.name,
        providerId: account.providerId,
        accountId: account.accountId,
        hasPassword: Boolean(account.password),
      })),
    );

    console.log("Total matching accounts:", accounts.length);
  } finally {
    await mongoose.disconnect();
  }
}

void checkAdminCredential().catch((error: unknown) => {
  console.error("Credential check failed:", error);
  process.exitCode = 1;
});