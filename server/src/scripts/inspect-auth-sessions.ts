import dns from "node:dns";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function inspectSessions(): Promise<void> {
  try {
    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("Database connection unavailable.");
    }

    const collections = await db.listCollections().toArray();

    console.info(
      "Collections:",
      collections.map((collection) => collection.name),
    );

    const sessionCollection = db.collection("session");

    const sessions = await sessionCollection
      .find({})
      .project({
        _id: 1,
        userId: 1,
        expiresAt: 1,
        createdAt: 1,
      })
      .limit(10)
      .toArray();

    console.info(
      "Session records:",
      JSON.stringify(sessions, null, 2),
    );
  } catch (error) {
    console.error("Session inspection failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void inspectSessions();