import type { ITournamentGame, IPlayerStat, PointType } from "@/models/TournamentMatch";
import type { GameType } from "@/models/Tournament";

// Tennis raw-point to display label
export const RAW_TO_LABEL: Record<number, string> = {
  0: "0",
  1: "15",
  2: "30",
  3: "40",
};

// ── Break point detection ────────────────────────────────────────────────────

/**
 * Returns true if the current game state is a break point situation
 * (the receiver is one point away from winning the game while the server trails).
 */
export function isBreakPoint(game: ITournamentGame): boolean {
  const { servingSide, team1RawPoints: t1, team2RawPoints: t2 } = game;
  const serverRaw = servingSide === "team1" ? t1 : t2;
  const receiverRaw = servingSide === "team1" ? t2 : t1;

  // Standard: receiver at 40 (raw=3) and server behind
  if (receiverRaw === 3 && serverRaw < 3) return true;
  // Deuce has passed: receiver has advantage (raw=4)
  if (receiverRaw === 4 && serverRaw === 3) return true;
  return false;
}

// ── Game completion check ────────────────────────────────────────────────────

/**
 * After adding rawPoints, determine if this game is over.
 * Returns winner side or null if game continues.
 */
export function checkGameWinner(
  t1Raw: number,
  t2Raw: number
): "team1" | "team2" | null {
  // Standard win: reach 4 raw points (game won without deuce)
  if (t1Raw >= 4 && t1Raw - t2Raw >= 2) return "team1";
  if (t2Raw >= 4 && t2Raw - t1Raw >= 2) return "team2";
  return null;
}

// ── Power point logic ────────────────────────────────────────────────────────

/**
 * Returns the number of raw points a winning side earns for this point.
 * If the winning side has an active (non-consumed) power point, returns 2.
 */
export function pointValue(
  winningSide: "team1" | "team2",
  game: ITournamentGame
): number {
  const pp = game.powerPoint;
  if (
    pp.usedBySide === winningSide &&
    !pp.consumed &&
    pp.activatedAtPoint !== null
  ) {
    return 2;
  }
  return 1;
}

// ── Mixed doubles final-game serving rule ────────────────────────────────────

/**
 * On match point in mixed doubles: a male server cannot serve on the
 * last potential point if the receiver is female (and vice versa — a female
 * server situation means only woman-to-woman is valid).
 *
 * Returns an error string if the pairing is illegal, or null if allowed.
 */
export function validateMixedDoublesServingRule(params: {
  gameType: GameType;
  isMatchPoint: boolean;
  serverGender: "male" | "female";
  targetReceiverGender: "male" | "female";
}): string | null {
  const { gameType, isMatchPoint, serverGender, targetReceiverGender } = params;
  if (gameType !== "mixed_doubles" || !isMatchPoint) return null;

  if (serverGender === "male" && targetReceiverGender === "female") {
    return "Mixed doubles final-game rule: a male server cannot serve to a female receiver on the last point of the match.";
  }
  if (serverGender === "female" && targetReceiverGender === "male") {
    return "Mixed doubles final-game rule: when a female is serving the final point, only woman-to-woman is allowed.";
  }
  return null;
}

// ── Stat accumulation ────────────────────────────────────────────────────────

export function emptyPlayerStat(): IPlayerStat {
  return {
    aces: 0,
    winners: 0,
    unforcedErrors: 0,
    doubleFaults: 0,
    firstServePointsWon: 0,
    secondServePointsWon: 0,
    breakPointsWon: 0,
    breakPointsSaved: 0,
  };
}

/**
 * Apply a point's effects to the playerStats map.
 * serverId — the ObjectId string of the current server.
 * winnerId — the ObjectId string of the player who won the point.
 * loserId  — the ObjectId string of the player who lost the point.
 */
export function applyStatForPoint(params: {
  stats: Map<string, IPlayerStat>;
  serverId: string;
  winnerId: string;
  loserId: string;
  type: PointType;
  wasBreakPoint: boolean;
  wasBreakPointConverted: boolean;
  isFirstServe: boolean;
}): void {
  const { stats, serverId, winnerId, loserId, type, wasBreakPoint, wasBreakPointConverted, isFirstServe } = params;

  if (!stats.has(winnerId)) stats.set(winnerId, emptyPlayerStat());
  if (!stats.has(loserId)) stats.set(loserId, emptyPlayerStat());
  if (!stats.has(serverId)) stats.set(serverId, emptyPlayerStat());

  const winnerStat = stats.get(winnerId)!;
  const loserStat = stats.get(loserId)!;
  const serverStat = stats.get(serverId)!;

  switch (type) {
    case "ace":
      serverStat.aces += 1;
      if (isFirstServe) serverStat.firstServePointsWon += 1;
      else serverStat.secondServePointsWon += 1;
      break;
    case "winner":
      // Server hits a groundstroke winner
      winnerStat.winners += 1;
      if (isFirstServe) serverStat.firstServePointsWon += 1;
      else serverStat.secondServePointsWon += 1;
      break;
    case "return_winner":
    case "good_return":
      // Receiver wins point off the return
      winnerStat.winners += 1;
      break;
    case "unforced_error_server":
      // Server makes unforced error → receiver wins
      serverStat.unforcedErrors += 1;
      break;
    case "unforced_error_receiver":
      // Receiver makes unforced error → server wins
      loserStat.unforcedErrors += 1;
      if (isFirstServe) serverStat.firstServePointsWon += 1;
      else serverStat.secondServePointsWon += 1;
      break;
    case "double_fault":
      serverStat.doubleFaults += 1;
      break;
  }

  if (wasBreakPoint) {
    if (wasBreakPointConverted) {
      // Receiver broke serve
      winnerStat.breakPointsWon += 1;
    } else {
      // Server saved the break point
      serverStat.breakPointsSaved += 1;
    }
  }
}

// ── Round-robin schedule generator ──────────────────────────────────────────

export function generateRoundRobin(
  teamIds: string[]
): { team1: string; team2: string; round: number }[] {
  const pairings: { team1: string; team2: string; round: number }[] = [];
  for (let i = 0; i < teamIds.length; i++) {
    for (let j = i + 1; j < teamIds.length; j++) {
      pairings.push({ team1: teamIds[i], team2: teamIds[j], round: pairings.length + 1 });
    }
  }
  return pairings;
}
