import mongoose from "mongoose";
import { env } from "./env.js";

type MongoClient = ReturnType<typeof mongoose.connection.getClient>;
type MongoDb = NonNullable<typeof mongoose.connection.db>;

interface DbCache {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
}

const globalForDb = globalThis as typeof globalThis & {
  __bloodDropDbCache?: DbCache;
};

const cache: DbCache =
  globalForDb.__bloodDropDbCache ??
  (globalForDb.__bloodDropDbCache = { conn: null, promise: null });

export async function connectDB(): Promise<typeof mongoose> {
  if (cache.conn && mongoose.connection.readyState === 1) {
    return cache.conn;
  }

  // If a previous connection closed or errored, clear stale cache and reconnect.
  if (mongoose.connection.readyState === 0 || mongoose.connection.readyState === 3) {
    cache.conn = null;
    cache.promise = null;
  }

  if (!cache.promise) {
    cache.promise = mongoose
      .connect(env.MONGODB_URI)
      .then((m) => {
        cache.conn = m;
        console.log("MongoDB connected");
        return m;
      })
      .catch((error) => {
        cache.conn = null;
        cache.promise = null;
        throw error;
      });
  }

  return cache.promise;
}

export function getMongoClient(): MongoClient {
  return mongoose.connection.getClient();
}

export function getMongoDb(): MongoDb {
  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB is not connected yet. Call connectDB() first.");
  }
  return db;
}
