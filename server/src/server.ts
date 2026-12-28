
import dns from "node:dns";

import app from "./app";
import { connectDatabase } from "./config/database";
import { env } from "./config/env";

// Use Google DNS for MongoDB Atlas SRV lookups.
dns.setServers(["8.8.8.8", "8.8.4.4"]);

async function startServer(): Promise<void> {
  try {
    await connectDatabase();

    app.listen(env.PORT, () => {
      console.info(
        `ROKTO-SETU API running on port ${env.PORT}.`,
      );
    });
  } catch (error) {
    console.error("Failed to start ROKTO-SETU API:", error);
    process.exit(1);
  }
}

void startServer();
