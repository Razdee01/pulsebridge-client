import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { MongoClient } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";

const mongoUri = process.env.DATABASE_URL || process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("Missing DATABASE_URL or MONGODB_URI environment variable.");
}

const globalForMongo = globalThis as typeof globalThis & {
  __pulsebridgeAuthMongoClient?: MongoClient;
};

const client =
  globalForMongo.__pulsebridgeAuthMongoClient ?? new MongoClient(mongoUri);

if (process.env.NODE_ENV !== "production") {
  globalForMongo.__pulsebridgeAuthMongoClient = client;
} else {
  // Keep one cached client per warm Vercel serverless instance
  globalForMongo.__pulsebridgeAuthMongoClient = client;
}

const db = client.db("pulsebridge");

export const auth = betterAuth({
  database: mongodbAdapter(db, {
    client,
  }),
  emailAndPassword: {
    enabled: true,
  },
  plugins: [bearer()],
});
