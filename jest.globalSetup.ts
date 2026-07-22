import { MongoMemoryServer } from "mongodb-memory-server";

export default async function globalSetup() {
  const mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  (global as unknown as Record<string, unknown>).__MONGO_SERVER__ = mongoServer;
}
