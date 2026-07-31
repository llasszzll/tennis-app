import mongoose, { Document, Schema, Types } from "mongoose";

export interface ITeamPlayer {
  player: Types.ObjectId;
  gender: "male" | "female";
  isLead: boolean;
}

export interface ITournamentTeam extends Document {
  tournament: Types.ObjectId;
  club?: Types.ObjectId;
  name: string;
  players: ITeamPlayer[];
  totalGamesWon: number;
  totalGamesAgainst: number;
  createdAt: Date;
  updatedAt: Date;
}

const TeamPlayerSchema = new Schema<ITeamPlayer>(
  {
    player: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    gender: { type: String, enum: ["male", "female"], required: true },
    isLead: { type: Boolean, default: false },
  },
  { _id: false }
);

const TournamentTeamSchema = new Schema<ITournamentTeam>(
  {
    tournament: {
      type: Schema.Types.ObjectId,
      ref: "Tournament",
      required: true,
    },
    club: { type: Schema.Types.ObjectId, ref: "Club" },
    name: { type: String, required: true, trim: true },
    players: [TeamPlayerSchema],
    totalGamesWon: { type: Number, default: 0 },
    totalGamesAgainst: { type: Number, default: 0 },
  },
  { timestamps: true }
);

TournamentTeamSchema.index({ tournament: 1 });

export const TournamentTeam =
  (mongoose.models.TournamentTeam as mongoose.Model<ITournamentTeam>) ||
  mongoose.model<ITournamentTeam>("TournamentTeam", TournamentTeamSchema);
