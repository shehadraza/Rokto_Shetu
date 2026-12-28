
import dns from "node:dns";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";

// Match the DNS workaround used by the existing database scripts.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function promoteAdmin(): Promise<void> {
  try {
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();

    if (!adminEmail) {
      throw new Error("ADMIN_EMAIL is missing from server .env");
    }

    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection is unavailable.");
    }

    const users = db.collection("user");

    const user = await users.findOne({
      email: adminEmail,
    });

    if (!user) {
      throw new Error(
        "Admin account not found. Register this email first, then run this script again.",
      );
    }

    await users.updateOne(
      { _id: user._id },
      {
        $set: {
          role: "admin",
          status: "active",
          updatedAt: new Date(),
        },
      },
    );

    const verified = await users.findOne(
      { _id: user._id },
      { projection: { email: 1, role: 1, status: 1 } },
    );

    console.info("Admin account configured successfully.");
    console.info({
      email: verified?.email,
      role: verified?.role,
      status: verified?.status,
    });
  } finally {
    await mongoose.disconnect();
  }
}

void promoteAdmin().catch((error: unknown) => {
  console.error("Admin setup failed:", error);
  process.exitCode = 1;
});
