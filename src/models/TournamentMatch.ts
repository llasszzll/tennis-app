import mongoose, { Document, Schema, Types } from "mongoose";

export type PointType =
  | "ace"               // server unreturnable serve → server wins
  | "winner"            // server groundstroke winner → server wins
  | "return_winner"     // receiver hits outright winner → receiver wins
  | "double_fault"      // server double fault → receiver wins
  | "unforced_error_server"   // server unforced error → receiver wins
  | "unforced_error_receiver" // receiver unforced error → server wins
  | "good_return";      // receiver good return of service → receiver wins

export interface ITournamentPoint {
  pointNumber: number;
  servingPlayer: Types.ObjectId;
  winningSide: "team1" | "team2";
  winningPlayer: Types.ObjectId;
  type: PointType;
  isPowerPoint: boolean;
  wasBreakPoint: boolean;
  wasBreakPointConverted: boolean;
}

export interface IPowerPoint {
  usedBySide: "team1" | "team2" | null;
  activatedAtPoint: number | null;
  consumed: boolean;
}

export interface ITournamentGame {
  gameNumber: number;
  servingPlayer: Types.ObjectId;
  servingSide: "team1" | "team2";
  team1RawPoints: number;
  team2RawPoints: number;
  powerPoint: IPowerPoint;
  points: ITournamentPoint[];
  winnerSide?: "team1" | "team2";
  winner?: Types.ObjectId;
  isComplete: boolean;
}

export interface IPlayerStat {
  aces: number;
  winners: number;
  unforcedErrors: number;
  doubleFaults: number;
  firstServePointsWon: number;
  secondServePointsWon: number;
  breakPointsWon: number;
  breakPointsSaved: number;
}

export interface ITournamentMatch extends Document {
  tournament: Types.ObjectId;
  team1: Types.ObjectId;
  team2: Types.ObjectId;
  round: number;
  gameType: "mens_singles" | "womens_singles" | "mens_doubles" | "womens_doubles" | "mixed_doubles";
  status: "scheduled" | "in_progress" | "pending_confirmation" | "completed";
  startTime?: Date;
  timerExpiresAt?: Date;
  team1GamesWon: number;
  team2GamesWon: number;
  gamesTarget: number;
  games: ITournamentGame[];
  playerStats: Map<string, IPlayerStat>;
  scoredBy?: Types.ObjectId;
  team1Confirmed: boolean;
  team2Confirmed: boolean;
  team1ConfirmedBy?: Types.ObjectId;
  team2ConfirmedBy?: Types.ObjectId;
  disputedBy?: Types.ObjectId;
  winner?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

// ── Embedded schemas ────────────────────────────────────────────────────────

const TournamentPointSchema = new Schema<ITournamentPoint>(
  {
    pointNumber: { type: Number, required: true },
    servingPlayer: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    winningSide: { type: String, enum: ["team1", "team2"], required: true },
    winningPlayer: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    type: {
      type: String,
      enum: ["ace", "winner", "return_winner", "double_fault", "unforced_error_server", "unforced_error_receiver", "good_return"],
      required: true,
    },
    isPowerPoint: { type: Boolean, default: false },
    wasBreakPoint: { type: Boolean, default: false },
    wasBreakPointConverted: { type: Boolean, default: false },
  },
  { _id: false }
);

const PowerPointSchema = new Schema<IPowerPoint>(
  {
    usedBySide: { type: String, enum: ["team1", "team2", null], default: null },
    activatedAtPoint: { type: Number, default: null },
    consumed: { type: Boolean, default: false },
  },
  { _id: false }
);

const TournamentGameSchema = new Schema<ITournamentGame>(
  {
    gameNumber: { type: Number, required: true },
    servingPlayer: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    servingSide: { type: String, enum: ["team1", "team2"], required: true },
    team1RawPoints: { type: Number, default: 0 },
    team2RawPoints: { type: Number, default: 0 },
    powerPoint: { type: PowerPointSchema, default: () => ({ usedBySide: null, activatedAtPoint: null, consumed: false }) },
    points: [TournamentPointSchema],
    winnerSide: { type: String, enum: ["team1", "team2"] },
    winner: { type: Schema.Types.ObjectId, ref: "TournamentTeam" },
    isComplete: { type: Boolean, default: false },
  },
  { _id: false }
);

const PlayerStatSchema = new Schema<IPlayerStat>(
  {
    aces: { type: Number, default: 0 },
    winners: { type: Number, default: 0 },
    unforcedErrors: { type: Number, default: 0 },
    doubleFaults: { type: Number, default: 0 },
    firstServePointsWon: { type: Number, default: 0 },
    secondServePointsWon: { type: Number, default: 0 },
    breakPointsWon: { type: Number, default: 0 },
    breakPointsSaved: { type: Number, default: 0 },
  },
  { _id: false }
);

// ── Top-level match schema ───────────────────────────────────────────────────

const TournamentMatchSchema = new Schema<ITournamentMatch>(
  {
    tournament: { type: Schema.Types.ObjectId, ref: "Tournament", required: true },
    team1: { type: Schema.Types.ObjectId, ref: "TournamentTeam", required: true },
    team2: { type: Schema.Types.ObjectId, ref: "TournamentTeam", required: true },
    round: { type: Number, required: true },
    gameType: {
      type: String,
      enum: ["mens_singles", "womens_singles", "mens_doubles", "womens_doubles", "mixed_doubles"],
      required: true,
    },
    status: {
      type: String,
      enum: ["scheduled", "in_progress", "pending_confirmation", "completed"],
      default: "scheduled",
    },
    startTime: { type: Date },
    timerExpiresAt: { type: Date },
    team1GamesWon: { type: Number, default: 0 },
    team2GamesWon: { type: Number, default: 0 },
    gamesTarget: { type: Number, default: 4 },
    games: [TournamentGameSchema],
    playerStats: { type: Map, of: PlayerStatSchema, default: () => new Map() },
    scoredBy: { type: Schema.Types.ObjectId, ref: "User" },
    team1Confirmed: { type: Boolean, default: false },
    team2Confirmed: { type: Boolean, default: false },
    team1ConfirmedBy: { type: Schema.Types.ObjectId, ref: "User" },
    team2ConfirmedBy: { type: Schema.Types.ObjectId, ref: "User" },
    disputedBy: { type: Schema.Types.ObjectId, ref: "User" },
    winner: { type: Schema.Types.ObjectId, ref: "TournamentTeam" },
  },
  { timestamps: true }
);

export const TournamentMatch =
  (mongoose.models.TournamentMatch as mongoose.Model<ITournamentMatch>) ||
  mongoose.model<ITournamentMatch>("TournamentMatch", TournamentMatchSchema);
