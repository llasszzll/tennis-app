import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGODB_URI = uri;
  await mongoose.connect(uri);

  // mongodb.ts captures `global.mongooseCache` at import time into its own
  // module-level `cached` reference. We must MUTATE that same object (not
  // replace it) so connectToDatabase() sees conn is already set and skips
  // calling mongoose.connect() with the old placeholder URI.
  const g = global as unknown as Record<string, { conn: unknown; promise: unknown }>;
  const cache = g.mongooseCache;
  if (cache) {
    cache.conn = mongoose;
    cache.promise = null;
  } else {
    (global as unknown as Record<string, unknown>).mongooseCache = { conn: mongoose, promise: null };
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
  const g = global as unknown as Record<string, { conn: unknown; promise: unknown }>;
  const cache = g.mongooseCache;
  if (cache) { cache.conn = null; cache.promise = null; }
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key of Object.keys(collections)) {
    await collections[key].deleteMany({});
  }
});
