import { MongoClient } from "mongodb";
import mongoose from "mongoose";
import { env } from "./env.js";

export const mongoClient = new MongoClient(env.MONGODB_URI);
export const mongoDb = mongoClient.db();

export async function connectDB(): Promise<void> {
  await Promise.all([mongoose.connect(env.MONGODB_URI), mongoClient.connect()]);
  console.log("MongoDB connected");
}
