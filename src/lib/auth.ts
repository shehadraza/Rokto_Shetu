
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { jwt } from "better-auth/plugins";

import { mongoClient, mongoDatabase } from "@/lib/mongodb";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;

if (!secret) {
  throw new Error("BETTER_AUTH_SECRET is missing.");
}

if (!baseURL) {
  throw new Error("BETTER_AUTH_URL is missing.");
}

export const auth = betterAuth({
  appName: "ROKTO-SETU",

  baseURL,
  secret,

  trustedOrigins: [baseURL],

  database: mongodbAdapter(mongoDatabase, {
    client: mongoClient,
  }),

  emailAndPassword: {
    enabled: true,
  },

  user: {
    additionalFields: {
      bloodGroup: {
        type: "string",
        required: true,
        input: true,
      },

      district: {
        type: "string",
        required: true,
        input: true,
      },

      upazila: {
        type: "string",
        required: true,
        input: true,
      },

      role: {
        type: "string",
        required: false,
        defaultValue: "donor",
        input: false,
      },

      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
    },
  },

  plugins: [
    jwt(),
  ],
});
