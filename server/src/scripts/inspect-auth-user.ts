
import dns from "node:dns";
import mongoose from "mongoose";
import { connectDatabase } from "../config/database";

dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function inspectAuthUser(): Promise<void> {
  try {
    await connectDatabase();

    const db = mongoose.connection.db;

    if (!db) {
      throw new Error("MongoDB database connection is unavailable.");
    }

    const collection = db.collection("user");

    const totalUsers = await collection.countDocuments();

    const documents = await collection
      .find({})
      .sort({ createdAt: -1 })
      .limit(5)
      .toArray();

    console.info(
      JSON.stringify(
        {
          collection: "user",
          totalUsers,
          inspectedDocuments: documents.map((document) => ({
            idType: document._id?.constructor?.name ?? null,
            fields: Object.keys(document),
            hasBloodGroup: "bloodGroup" in document,
            hasDistrict: "district" in document,
            hasUpazila: "upazila" in document,
            hasRole: "role" in document,
            hasStatus: "status" in document,
          })),
        },
        null,
        2,
      ),
    );
  } catch (error) {
    console.error("Inspection failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void inspectAuthUser();
