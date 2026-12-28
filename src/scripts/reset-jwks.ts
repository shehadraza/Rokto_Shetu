import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";

dns.setServers(["1.1.1.1", "1.0.0.1"]);
loadEnvConfig(process.cwd());

async function resetJwks() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing.");
  }

  const backupPath = path.join(
    process.cwd(),
    "backups",
    "jwks-backup-before-reset.json",
  );

  if (!fs.existsSync(backupPath)) {
    throw new Error("JWKS backup not found. Reset cancelled.");
  }

  const backup = JSON.parse(fs.readFileSync(backupPath, "utf8"));

  if (
    backup.database !== "test" ||
    backup.collection !== "jwks" ||
    !Array.isArray(backup.records) ||
    backup.records.length !== 1
  ) {
    throw new Error("Backup validation failed. Reset cancelled.");
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();

    const db = client.db();

    if (db.databaseName !== "test") {
      throw new Error("Unexpected database. Reset cancelled.");
    }

    const collection = db.collection("jwks");
    const records = await collection.find({}).toArray();

    if (records.length !== 1) {
      throw new Error("JWKS record count changed. Reset cancelled.");
    }

    if (String(records[0]._id) !== String(backup.records[0]._id)) {
      throw new Error("Backup ID mismatch. Reset cancelled.");
    }

    const result = await collection.deleteOne({
      _id: records[0]._id,
    });

    if (result.deletedCount !== 1) {
      throw new Error("JWKS record was not deleted.");
    }

    console.log("JWKS reset successful.");
    console.log("Deleted records:", result.deletedCount);
    console.log("Backup remains محفوظ.");
  } finally {
    await client.close();
  }
}

resetJwks().catch((error) => {
  console.error("JWKS reset failed:", error.message);
  process.exitCode = 1;
});