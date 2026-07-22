// Runs before any test modules are loaded. Sets a placeholder MONGODB_URI so
// mongodb.ts does not throw at import time. The actual in-memory server URI
// is injected by jest.integration.setup.ts beforeAll, which also short-circuits
// connectToDatabase() via global.mongooseCache before any route is called.
process.env.MONGODB_URI = "mongodb://localhost/jest-placeholder";
