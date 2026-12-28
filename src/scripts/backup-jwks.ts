import dns from "node:dns";
import fs from "node:fs";
import path from "node:path";
import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";

dns.setServers(["1.1.1.1", "1.0.0.1"]);
loadEnvConfig(process.cwd());

async function backupJwks() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing.");
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();

    const db = client.db();
    const records = await db.collection("jwks").find({}).toArray();

    if (records.length === 0) {
      throw new Error("No JWKS records found. Backup stopped.");
    }

    const backupDir = path.join(process.cwd(), "backups");
    fs.mkdirSync(backupDir, { recursive: true });

    const backupPath = path.join(
      backupDir,
      "jwks-backup-before-reset.json",
    );

    fs.writeFileSync(
      backupPath,
      JSON.stringify(
        {
          database: db.databaseName,
          collection: "jwks",
          backedUpAt: new Date().toISOString(),
          records,
        },
        null,
        2,
      ),
      { flag: "wx" },
    );

    console.log("JWKS backup successful.");
    console.log("Database:", db.databaseName);
    console.log("Records backed up:", records.length);
    console.log("Backup file:", backupPath);
  } finally {
    await client.close();
  }
}

backupJwks().catch((error) => {
  console.error("Backup failed:", error.message);
  process.exitCode = 1;
});