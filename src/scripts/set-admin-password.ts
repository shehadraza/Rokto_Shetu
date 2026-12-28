
import dns from "node:dns";
import { MongoClient } from "mongodb";
import { hashPassword, verifyPassword } from "better-auth/crypto";
import { stdin, stdout } from "node:process";

dns.setServers(["1.1.1.1", "1.0.0.1"]);

function readHidden(prompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!stdin.isTTY || !stdin.setRawMode) {
      reject(new Error("Run this script directly in Windows CMD."));
      return;
    }

    stdout.write(prompt);
    stdin.setEncoding("utf8");
    stdin.setRawMode(true);
    stdin.resume();

    let value = "";

    const cleanup = () => {
      stdin.setRawMode(false);
      stdin.pause();
      stdin.removeListener("data", onData);
      stdout.write("\n");
    };

    const onData = (chunk: string) => {
      for (const char of chunk) {
        if (char === "\u0003") {
          cleanup();
          reject(new Error("Password setup cancelled."));
          return;
        }

        if (char === "\r" || char === "\n") {
          cleanup();
          resolve(value);
          return;
        }

        if (char === "\u007f" || char === "\b") {
          value = Array.from(value).slice(0, -1).join("");
          continue;
        }

        if (char >= " ") {
          value += char;
        }
      }
    };

    stdin.on("data", onData);
  });
}

async function main(): Promise<void> {
  process.loadEnvFile(".env.local");

  const uri = process.env.MONGODB_URI;

  if (!uri) {
    throw new Error("MONGODB_URI is missing from .env.local");
  }

  const email = "shehadraza30@gmail.com";
  const client = new MongoClient(uri);

  try {
    await client.connect();

    const db = client.db();

    const user = await db.collection("user").findOne({ email });

    if (!user || user.role !== "admin" || user.status !== "active") {
      throw new Error("Expected active Admin account was not found.");
    }

    const accounts = await db.collection("account")
      .find({
        userId: user._id,
        providerId: "credential",
        accountId: String(user._id),
      })
      .toArray();

    if (accounts.length !== 1) {
      throw new Error(
        `Expected exactly one credential account; found ${accounts.length}.`,
      );
    }

    const account = accounts[0];

    if (typeof account.password !== "string" || !account.password) {
      throw new Error("Existing password hash is missing.");
    }

    console.log("Admin account verified:", email);

    const password = await readHidden("Enter your new password: ");
    const confirmation = await readHidden("Confirm your new password: ");

    if (password.length < 12) {
      throw new Error("Password must contain at least 12 characters.");
    }

    if (password !== confirmation) {
      throw new Error("Passwords do not match.");
    }

    const newHash = await hashPassword(password);

    if (!(await verifyPassword({ hash: newHash, password }))) {
      throw new Error("New password verification failed.");
    }

    const result = await db.collection("account").updateOne(
      {
        _id: account._id,
        userId: user._id,
        providerId: "credential",
        accountId: String(user._id),
      },
      {
        $set: {
          password: newHash,
          updatedAt: new Date(),
        },
      },
    );

    if (result.modifiedCount !== 1) {
      throw new Error("Password update was not confirmed.");
    }

    console.log("\nAdmin password updated successfully.");
    console.log("Email:", email);
    console.log("Role: admin");
    console.log("Status: active");
    console.log("Password hash: verified (not displayed)");
  } finally {
    await client.close();
  }
}

main().catch((error: unknown) => {
  console.error("\nAdmin password setup failed:", error);
  process.exitCode = 1;
});
