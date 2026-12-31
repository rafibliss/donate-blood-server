import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { getMongoClient, getMongoDb } from "./db.js";
import { env } from "./env.js";

type MongoDb = ReturnType<typeof getMongoDb>;

function createAuth(db: MongoDb) {
  return betterAuth({
    database: mongodbAdapter(db as unknown as Parameters<typeof mongodbAdapter>[0], {
      client: getMongoClient() as unknown as NonNullable<
        Parameters<typeof mongodbAdapter>[1]
      >["client"],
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
  __bloodDropAuth?: { db: MongoDb; instance: AuthInstance };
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
