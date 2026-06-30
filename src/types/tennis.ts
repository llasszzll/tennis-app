export type PointValue = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type PlayerSide = "team1" | "team2";

export type SetStatus = "in_progress" | "completed" | "tiebreak";

export type MatchStatus = "in_progress" | "completed" | "abandoned";

export interface PlayerInfo {
  id: string;
  name: string;
}

export interface PointRecord {
  winnerId: string;
  isDoubleFault: boolean;
  pointNumber: number;
}

export interface GameState {
  gameNumber: number;
  serverId: string;
  points: PointRecord[];
  winnerId: string | null;
  isTiebreak: boolean;
  team1Score: number;
  team2Score: number;
  displayScore: string;
}

export interface SetState {
  setNumber: number;
  team1Games: number;
  team2Games: number;
  games: GameState[];
  winnerId: string | null;
  status: SetStatus;
}

export interface MatchConfig {
  bestOf: number;
  gamesPerSet: number;
  tiebreakAt: number;
}

export interface MatchState {
  id: string;
  players: { id: string; name: string; side: PlayerSide }[];
  isDoubles: boolean;
  config: MatchConfig;
  sets: SetState[];
  currentSetIndex: number;
  currentGameIndex: number;
  servingOrder: string[];
  currentServerId: string;
  serverIndex: number;
  winnerId: string | null;
  status: MatchStatus;
  doubleFaults: Record<string, number>;
}

export const POINT_NAMES: Record<number, string> = {
  0: "0",
  1: "15",
  2: "30",
  3: "40",
  4: "Ad",
  5: "—",
  6: "Game",
};

export function getPointDisplayName(team1Points: number, team2Points: number): string {
  if (team1Points >= 3 && team2Points >= 3) {
    if (team1Points === team2Points) return "Deuce";
    if (team1Points === team2Points + 1) return "Ad In";
    if (team2Points === team1Points + 1) return "Ad Out";
  }
  const p1 = POINT_NAMES[team1Points] ?? String(team1Points);
  const p2 = POINT_NAMES[team2Points] ?? String(team2Points);
  return `${p1} - ${p2}`;
}
