import mongoose, { Schema, Document, Model } from "mongoose";

export interface IPoint {
  winner: mongoose.Types.ObjectId;
  isDoubleFault: boolean;
  pointNumber: number;
}

export interface IGame {
  gameNumber: number;
  server: mongoose.Types.ObjectId;
  points: IPoint[];
  winner?: mongoose.Types.ObjectId;
  isTiebreak: boolean;
}

export interface ISet {
  setNumber: number;
  games: IGame[];
  team1Games: number;
  team2Games: number;
  winner?: mongoose.Types.ObjectId;
}

export interface IPlayerSlot {
  player: mongoose.Types.ObjectId;
  name: string;
  side: "team1" | "team2";
}

export interface IMatchConfig {
  bestOf: number;
  gamesPerSet: number;
  tiebreakAt: number;
}

export interface IMatch extends Document {
  players: IPlayerSlot[];
  isDoubles: boolean;
  config: IMatchConfig;
  sets: ISet[];
  currentSet: number;
  currentGame: number;
  servingOrder: mongoose.Types.ObjectId[];
  currentServer: mongoose.Types.ObjectId;
  winner?: mongoose.Types.ObjectId;
  status: "in_progress" | "completed" | "abandoned";
  createdBy: mongoose.Types.ObjectId;
  scoredBy?: mongoose.Types.ObjectId;
  scorerLockedAt?: Date;
  startTime: Date;
  endTime?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const PointSchema = new Schema<IPoint>(
  {
    winner: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    isDoubleFault: { type: Boolean, default: false },
    pointNumber: { type: Number, required: true },
  },
  { _id: false }
);

const GameSchema = new Schema<IGame>(
  {
    gameNumber: { type: Number, required: true },
    server: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    points: [PointSchema],
    winner: { type: Schema.Types.ObjectId, ref: "Player" },
    isTiebreak: { type: Boolean, default: false },
  },
  { _id: false }
);

const SetSchema = new Schema<ISet>(
  {
    setNumber: { type: Number, required: true },
    games: [GameSchema],
    team1Games: { type: Number, default: 0 },
    team2Games: { type: Number, default: 0 },
    winner: { type: Schema.Types.ObjectId, ref: "Player" },
  },
  { _id: false }
);

const PlayerSlotSchema = new Schema<IPlayerSlot>(
  {
    player: { type: Schema.Types.ObjectId, ref: "Player", required: true },
    name: { type: String, required: true },
    side: { type: String, enum: ["team1", "team2"], required: true },
  },
  { _id: false }
);

const MatchConfigSchema = new Schema<IMatchConfig>(
  {
    bestOf: { type: Number, required: true },
    gamesPerSet: { type: Number, required: true },
    tiebreakAt: { type: Number, required: true },
  },
  { _id: false }
);

const MatchSchema = new Schema<IMatch>(
  {
    players: [PlayerSlotSchema],
    isDoubles: { type: Boolean, default: false },
    config: MatchConfigSchema,
    sets: [SetSchema],
    currentSet: { type: Number, default: 0 },
    currentGame: { type: Number, default: 0 },
    servingOrder: [{ type: Schema.Types.ObjectId, ref: "Player" }],
    currentServer: { type: Schema.Types.ObjectId, ref: "Player" },
    winner: { type: Schema.Types.ObjectId, ref: "Player" },
    status: {
      type: String,
      enum: ["in_progress", "completed", "abandoned"],
      default: "in_progress",
    },
    createdBy: { type: Schema.Types.ObjectId, ref: "User", required: true },
    scoredBy: { type: Schema.Types.ObjectId, ref: "User" },
    scorerLockedAt: { type: Date },
    startTime: { type: Date, default: Date.now },
    endTime: { type: Date },
  },
  { timestamps: true }
);

MatchSchema.index({ createdBy: 1 });
MatchSchema.index({ "players.player": 1 });

const Match: Model<IMatch> =
  mongoose.models.Match || mongoose.model<IMatch>("Match", MatchSchema);

export default Match;
