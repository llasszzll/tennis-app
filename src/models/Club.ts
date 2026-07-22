import mongoose, { Document, Schema, Types } from "mongoose";

export interface IClubMember {
  player: Types.ObjectId;
  role: "player" | "manager";
  joinedAt: Date;
}

export interface IClub extends Document {
  name: string;
  description?: string;
  plan: "free" | "club";
  subscriptionStatus: "active" | "inactive" | "trial";
  subscriptionExpiresAt?: Date;
  adminUser: Types.ObjectId;
  managers: Types.ObjectId[];
  members: IClubMember[];
  createdAt: Date;
  updatedAt: Date;
}

const ClubMemberSchema = new Schema<IClubMember>(
  {
    player: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    role: { type: String, enum: ["player", "manager"], default: "player" },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const ClubSchema = new Schema<IClub>(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, trim: true },
    plan: { type: String, enum: ["free", "club"], default: "free" },
    subscriptionStatus: {
      type: String,
      enum: ["active", "inactive", "trial"],
      default: "inactive",
    },
    subscriptionExpiresAt: { type: Date },
    adminUser: { type: Schema.Types.ObjectId, ref: "User", required: true },
    managers: [{ type: Schema.Types.ObjectId, ref: "User" }],
    members: [ClubMemberSchema],
  },
  { timestamps: true }
);

ClubSchema.index({ name: "text" });

export const Club =
  (mongoose.models.Club as mongoose.Model<IClub>) ||
  mongoose.model<IClub>("Club", ClubSchema);
