import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;
if (!uri && process.env.NODE_ENV === "production") throw new Error("MONGODB_URI must be configured in production.");

type Cache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };
const globalCache = globalThis as typeof globalThis & { mongooseCache?: Cache };
const cache = globalCache.mongooseCache ??= { conn: null, promise: null };

export async function connectDatabase() {
  if (!uri) throw new Error("MongoDB is not configured. Set MONGODB_URI before using live operations.");
  if (cache.conn) return cache.conn;
  cache.promise ??= mongoose.connect(uri, { dbName: process.env.MONGODB_DB || "projectcourier", serverSelectionTimeoutMS: 8000 } as mongoose.ConnectOptions);
  try { cache.conn = await cache.promise; } catch (error) { cache.promise = null; throw error; }
  return cache.conn;
}
