import dns from "node:dns";
import { loadEnvConfig } from "@next/env";
import { MongoClient } from "mongodb";

dns.setServers(["1.1.1.1", "1.0.0.1"]);

loadEnvConfig(process.cwd());

async function inspectJwks() {
  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing.");
  }

  const client = new MongoClient(uri);

  try {
    await client.connect();

    const db = client.db();
    const records = await db
      .collection("jwks")
      .find(
        {},
        {
          projection: {
            privateKey: 1,
            publicKey: 1,
            alg: 1,
            createdAt: 1,
          },
        },
      )
      .toArray();

    console.log("Database:", db.databaseName);
    console.log("JWKS records:", records.length);

    for (const record of records) {
      let privateKeyShape = "unknown";

      try {
        const parsed = JSON.parse(record.privateKey);
        privateKeyShape =
          typeof parsed === "object" && parsed !== null
            ? Object.keys(parsed).join(", ")
            : typeof parsed;
      } catch {
        privateKeyShape = "not JSON";
      }

      console.log({
        id: String(record._id),
        alg: record.alg,
        createdAt: record.createdAt,
        privateKeyType: typeof record.privateKey,
        privateKeyShape,
        hasPublicKey: Boolean(record.publicKey),
      });
    }
  } finally {
    await client.close();
  }
}

inspectJwks().catch((error) => {
  console.error("Inspection failed:", error.message);
  process.exitCode = 1;
});