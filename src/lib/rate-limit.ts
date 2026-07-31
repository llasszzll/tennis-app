import { connectToDatabase } from "@/lib/mongodb";
import mongoose, { Schema, Model } from "mongoose";

interface IRateEntry {
  key: string;
  count: number;
  resetAt: Date;
}

const RateEntrySchema = new Schema<IRateEntry>({
  key: { type: String, required: true, unique: true },
  count: { type: Number, default: 1 },
  resetAt: { type: Date, required: true, index: { expires: 0 } },
});

const RateEntry: Model<IRateEntry> =
  (mongoose.models.RateEntry as Model<IRateEntry>) ||
  mongoose.model<IRateEntry>("RateEntry", RateEntrySchema);

export async function checkRateLimit(
  key: string,
  limit: number,
  windowMs: number
): Promise<boolean> {
  await connectToDatabase();
  const now = new Date();
  const resetAt = new Date(now.getTime() + windowMs);

  const entry = await RateEntry.findOneAndUpdate(
    { key, resetAt: { $gt: now } },
    { $inc: { count: 1 } },
    { new: true }
  );

  if (!entry) {
    await RateEntry.findOneAndUpdate(
      { key },
      { $set: { count: 1, resetAt } },
      { upsert: true }
    );
    return true;
  }

  return entry.count <= limit;
}
