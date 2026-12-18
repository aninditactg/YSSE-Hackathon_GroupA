import { MongoClient, type Db } from "mongodb";
import { DependencyUnavailableError } from "./errors";

/**
 * Server-only MongoClient (ARCH-02): one cached promise per warm instance,
 * reset after a failed connection. Secrets stay outside client bundles.
 * When MONGODB_URI is unset the app runs in fixture demo mode (see repositories).
 */

declare global {
  var __detectifyMongo: Promise<MongoClient> | undefined;
}

export function isMongoConfigured(): boolean {
  return Boolean(process.env.MONGODB_URI && process.env.MONGODB_DB);
}

export async function getDb(): Promise<Db> {
  if (!isMongoConfigured()) {
    throw new DependencyUnavailableError("Database is not configured.");
  }
  if (!globalThis.__detectifyMongo) {
    const client = new MongoClient(process.env.MONGODB_URI as string, {
      serverSelectionTimeoutMS: 5000,
    });
    globalThis.__detectifyMongo = client.connect().catch((err) => {
      globalThis.__detectifyMongo = undefined;
      throw err;
    });
  }
  try {
    const client = await globalThis.__detectifyMongo;
    return client.db(process.env.MONGODB_DB);
  } catch {
    globalThis.__detectifyMongo = undefined;
    throw new DependencyUnavailableError();
  }
}
