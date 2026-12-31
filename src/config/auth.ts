import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import type { Db } from "mongodb";
import { getMongoClient, getMongoDb } from "./db.js";
import { env } from "./env.js";

function createAuth(db: Db) {
  return betterAuth({
    database: mongodbAdapter(db, {
      client: getMongoClient(),
    }),
    baseURL: env.SERVER_URL,
    secret: env.BETTER_AUTH_SECRET,
    trustedOrigins: [env.CLIENT_URL],
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: false,
    },
    advanced: {
      defaultCookieAttributes:
        env.NODE_ENV === "production"
          ? { sameSite: "none", secure: true }
          : { sameSite: "lax", secure: false },
    },
    user: {
      additionalFields: {
        avatar: {
          type: "string",
          required: false,
          defaultValue: "",
        },
        bloodGroup: {
          type: "string",
          required: true,
        },
        district: {
          type: "string",
          required: true,
        },
        upazila: {
          type: "string",
          required: true,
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
  });
}

type AuthInstance = ReturnType<typeof createAuth>;

const globalForAuth = globalThis as typeof globalThis & {
  __bloodDropAuth?: { db: Db; instance: AuthInstance };
};

export function getAuth(): AuthInstance {
  const db = getMongoDb();
  if (!globalForAuth.__bloodDropAuth || globalForAuth.__bloodDropAuth.db !== db) {
    globalForAuth.__bloodDropAuth = {
      db,
      instance: createAuth(db),
    };
  }
  return globalForAuth.__bloodDropAuth.instance;
}
