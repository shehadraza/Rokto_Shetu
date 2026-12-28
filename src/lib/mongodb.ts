
import { MongoClient } from "mongodb";

const originalUri = process.env.MONGODB_URI;

if (!originalUri) {
  throw new Error("MONGODB_URI is missing from .env.local");
}

function createLocalMongoUri(uri: string): string {
  const match = uri.match(
    /^mongodb\+srv:\/\/(.+@)?([^/?]+)(\/[^?]*)?(\?.*)?$/,
  );

  if (!match || match[2] !== "cluster0.zdg2rp4.mongodb.net") {
    throw new Error("Unexpected MongoDB Atlas connection string.");
  }

  const credentials = match[1] ?? "";
  const databasePath = match[3] ?? "/";

  const hosts = [
    "ac-mheakip-shard-00-00.zdg2rp4.mongodb.net:27017",
    "ac-mheakip-shard-00-01.zdg2rp4.mongodb.net:27017",
    "ac-mheakip-shard-00-02.zdg2rp4.mongodb.net:27017",
  ].join(",");

  return (
    `mongodb://${credentials}${hosts}${databasePath}` +
    "?tls=true&replicaSet=atlas-be00bu-shard-0" +
    "&authSource=admin&retryWrites=true&w=majority"
  );
}

// Keep the local DNS workaround only for local development.
// Production uses MongoDB Atlas's original SRV connection string.
const mongoUri =
  process.env.NODE_ENV === "production"
    ? originalUri
    : createLocalMongoUri(originalUri);

const globalForMongo = globalThis as typeof globalThis & {
  mongoClient?: MongoClient;
};

export const mongoClient =
  globalForMongo.mongoClient ?? new MongoClient(mongoUri);

globalForMongo.mongoClient = mongoClient;

export const mongoDatabase = mongoClient.db();
