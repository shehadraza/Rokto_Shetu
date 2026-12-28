import fs from "node:fs";
import { MongoClient } from "mongodb";

async function main() {
  const contents = fs.readFileSync(".env.local", "utf8");
  const line = contents
    .split(/\r?\n/)
    .find((item) => item.startsWith("MONGODB_URI="));

  if (!line) {
    throw new Error("MONGODB_URI missing");
  }

  const original = line
    .slice("MONGODB_URI=".length)
    .trim()
    .replace(/^["']|["']$/g, "");

  const match = original.match(
    /^mongodb\+srv:\/\/(.+@)?([^/?]+)(\/[^?]*)?(\?.*)?$/,
  );

  if (!match || match[2] !== "cluster0.zdg2rp4.mongodb.net") {
    throw new Error("Unexpected MongoDB URI format or hostname");
  }

  const credentials = match[1] ?? "";
  const databasePath = match[3] ?? "/";

  const hosts = [
    "ac-mheakip-shard-00-00.zdg2rp4.mongodb.net:27017",
    "ac-mheakip-shard-00-01.zdg2rp4.mongodb.net:27017",
    "ac-mheakip-shard-00-02.zdg2rp4.mongodb.net:27017",
  ].join(",");

  const standardUri =
    `mongodb://${credentials}${hosts}${databasePath}` +
    "?tls=true&replicaSet=atlas-be00bu-shard-0" +
    "&authSource=admin&retryWrites=true&w=majority";

  const client = new MongoClient(standardUri, {
    serverSelectionTimeoutMS: 10000,
  });

  try {
    await client.connect();
    await client.db().command({ ping: 1 });

    console.log("STANDARD CONNECTION: SUCCESS");
    console.log("MongoDB ping: SUCCESS");
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.log("STANDARD CONNECTION: FAILED");
  console.log("Error code:", error.code ?? "unknown");
  console.log("Error message:", error.message);
});