import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { env } from "./env.js";

export const mongoClient = new MongoClient(env.MONGODB_URI);
export const mongoDb = mongoClient.db();

let cachedPromise: Promise<void> | null = null;
let isConnected = false;

export async function connectDB(): Promise<void> {
  if (isConnected && mongoose.connection.readyState === 1) {
    return;
  }

  if (!cachedPromise) {
    cachedPromise = Promise.all([
      mongoose.connect(env.MONGODB_URI),
      mongoClient.connect(),
    ])
      .then(() => {
        isConnected = true;
        console.log("MongoDB connected");
      })
      .catch((error) => {
        cachedPromise = null;
        throw error;
      });
  }

  await cachedPromise;
}
