
import dns from "node:dns";
import mongoose, { Types } from "mongoose";
import { connectDatabase } from "../config/database";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

const testUserId = "6b26a28e87b11b0f9734d13e";

async function revokeTestSessions(): Promise<void> {
  try {
    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection unavailable.");
    }

    const userObjectId = new Types.ObjectId(testUserId);

    const filter = {
      $or: [
        { userId: testUserId },
        { userId: userObjectId },
      ],
    };

    const result = await db.collection("session").deleteMany(filter);

    const remainingSessions = await db
      .collection("session")
      .countDocuments(filter);

    console.info("Test account session revocation completed.");
    console.info({
      deletedSessions: result.deletedCount,
      remainingSessions,
    });
  } catch (error) {
    console.error("Session revocation failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void revokeTestSessions();
