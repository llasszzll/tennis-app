import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPlayer extends Document {
  userRef?: mongoose.Types.ObjectId;
  fullName: string;
  inviteToken?: string;
  inviteEmail?: string;
  inviteAccepted: boolean;
  linkedPlayers: mongoose.Types.ObjectId[];
  homeClub?: mongoose.Types.ObjectId;
  gender?: "male" | "female";
  stats: {
    wins: number;
    losses: number;
    totalDoubleFaults: number;
    setsWon: number;
    setsLost: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const PlayerSchema = new Schema<IPlayer>(
  {
    userRef: {
      type: Schema.Types.ObjectId,
      ref: "User",
    },
    fullName: {
      type: String,
      required: true,
      trim: true,
    },
    inviteToken: {
      type: String,
      unique: true,
      sparse: true,
    },
    inviteEmail: {
      type: String,
      sparse: true,
    },
    inviteAccepted: {
      type: Boolean,
      default: false,
    },
    linkedPlayers: [
      {
        type: Schema.Types.ObjectId,
        ref: "Player",
      },
    ],
    homeClub: { type: Schema.Types.ObjectId, ref: "Club" },
    gender: { type: String, enum: ["male", "female"] },
    stats: {
      wins: { type: Number, default: 0 },
      losses: { type: Number, default: 0 },
      totalDoubleFaults: { type: Number, default: 0 },
      setsWon: { type: Number, default: 0 },
      setsLost: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

PlayerSchema.index({ userRef: 1 });
PlayerSchema.index({ inviteEmail: 1 });

const Player: Model<IPlayer> =
  mongoose.models.Player || mongoose.model<IPlayer>("Player", PlayerSchema);

export default Player;
