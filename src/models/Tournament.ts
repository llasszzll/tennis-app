import mongoose, { Document, Schema, Types } from "mongoose";

export type GameType =
  | "mens_singles"
  | "womens_singles"
  | "mens_doubles"
  | "womens_doubles"
  | "mixed_doubles";

export interface ITournament extends Document {
  club: Types.ObjectId;
  name: string;
  date: Date;
  gameTypes: GameType[];
  status: "draft" | "active" | "completed";
  teams: Types.ObjectId[];
  matches: Types.ObjectId[];
  timerMinutes: number;
  publicSharing: boolean;
  createdBy: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const TournamentSchema = new Schema<ITournament>(
  {
    club: { type: Schema.Types.ObjectId, ref: "Club", required: true },
    name: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    gameTypes: {
      type: [{ type: String, enum: ["mens_singles", "womens_singles", "mens_doubles", "womens_doubles", "mixed_doubles"] }],
      required: true,
      validate: [(v: string[]) => v.length > 0, "At least one game type is required"],
    },
    status: {
      type: String,
      enum: ["draft", "active", "completed"],
      default: "draft",
    },
    teams: [{ type: Schema.Types.ObjectId, ref: "TournamentTeam" }],
    matches: [{ type: Schema.Types.ObjectId, ref: "TournamentMatch" }],
    timerMinutes: { type: Number, default: 60 },
    publicSharing: { type: Boolean, default: false },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
  },
  { timestamps: true }
);

export const Tournament =
  (mongoose.models.Tournament as mongoose.Model<ITournament>) ||
  mongoose.model<ITournament>("Tournament", TournamentSchema);
