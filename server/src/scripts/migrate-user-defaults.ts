
import dns from "node:dns";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function migrateUserDefaults(): Promise<void> {
  try {
    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("MongoDB connection is unavailable.");
    }

    const result = await db.collection("user").updateMany(
      {
        $or: [
          { role: { $exists: false } },
          { status: { $exists: false } },
        ],
      },
      {
        $set: {
          role: "donor",
          status: "active",
        },
      },
    );

    console.info("User defaults migration completed.");
    console.info({
      matchedUsers: result.matchedCount,
      modifiedUsers: result.modifiedCount,
    });
  } catch (error) {
    console.error("User defaults migration failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void migrateUserDefaults();
