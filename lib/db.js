import mongoose from "mongoose";

const uri = process.env.MONGODB_URI;

let cache = globalThis.__numberoutMongoose;
if (!cache) cache = globalThis.__numberoutMongoose = { conn: null, promise: null };

export async function connectDB() {
  if (!uri) {
    const error = new Error("MongoDB is not configured. Create .env.local and set MONGODB_URI to a reachable MongoDB replica set.");
    error.status = 503;
    throw error;
  }
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    cache.promise = mongoose.connect(uri, {
      bufferCommands: false,
      maxPoolSize: 25,
      minPoolSize: 2,
      serverSelectionTimeoutMS: 8000,
    });
  }
  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    if (error.status) throw error;
    const unavailable = new Error("MongoDB could not be reached. Check MONGODB_URI and confirm the database is accessible.");
    unavailable.status = 503;
    unavailable.cause = error;
    throw unavailable;
  }
}
