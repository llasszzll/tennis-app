import { NextResponse } from "next/server";
import { Types } from "mongoose";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";
import { TournamentTeam } from "@/models/TournamentTeam";
import { Tournament } from "@/models/Tournament";
import { Club } from "@/models/Club";
import Player from "@/models/Player";
import {
  isBreakPoint,
  checkGameWinner,
  pointValue,
  applyStatForPoint,
  validateMixedDoublesServingRule,
} from "@/lib/tournament-engine";

/**
 * POST /api/tournament-matches/[id]/point
 * Body: {
 *   winningSide: "team1" | "team2",
 *   winningPlayerId: string,
 *   type: "ace" | "winner" | "unforced_error" | "double_fault",
 *   activatePowerPoint?: boolean,   // non-serving side wants to activate power point THIS point
 *   isFirstServe?: boolean,         // default true
 *   receiverPlayerId?: string,      // required for mixed_doubles serving rule check
 * }
 */
export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const match = await TournamentMatch.findById(params.id);
    if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });

    if (match.status !== "in_progress") {
      return NextResponse.json({ error: "Match is not in progress" }, { status: 400 });
    }

    // ── Load both teams upfront — used for access control and participant validation ──
    const [t1, t2] = await Promise.all([
      TournamentTeam.findById(match.team1).select("players").lean(),
      TournamentTeam.findById(match.team2).select("players").lean(),
    ]);

    // ─�� Access control: only team members or club admins/managers may score ──
    const tournament = await Tournament.findById(match.tournament).select("club").lean();
    const club = tournament ? await Club.findById(tournament.club).select("adminUser managers").lean() : null;
    const isClubAdmin =
      club?.adminUser.toString() === userId ||
      (club?.managers ?? []).some((m) => m.toString() === userId);

    if (!isClubAdmin) {
      const userPlayer = await Player.findOne({ userRef: userId }).select("_id").lean();
      const pid = userPlayer?._id.toString();
      const isOnTeam =
        pid &&
        (t1?.players.some((p) => p.player.toString() === pid) ||
          t2?.players.some((p) => p.player.toString() === pid));
      if (!isOnTeam) {
        return NextResponse.json(
          { error: "Only players on this match's teams or club admins may score" },
          { status: 403 }
        );
      }
    }

    // Timer check
    if (match.timerExpiresAt && new Date() > match.timerExpiresAt) {
      await expireMatch(match);
      return NextResponse.json({ error: "Match timer has expired", match }, { status: 400 });
    }

    const {
      winningSide: clientWinningSide,
      winningPlayerId,
      type,
      activatePowerPoint = false,
      isFirstServe = true,
      receiverPlayerId,
    } = await request.json();

    if (!winningPlayerId || !type) {
      return NextResponse.json(
        { error: "winningPlayerId and type are required" },
        { status: 400 }
      );
    }

    // ── Verify winningPlayerId is an actual participant in this match ──
    const allMatchPlayerIds = [
      ...(t1?.players.map((p) => p.player.toString()) ?? []),
      ...(t2?.players.map((p) => p.player.toString()) ?? []),
    ];
    if (!allMatchPlayerIds.includes(winningPlayerId)) {
      return NextResponse.json(
        { error: "winningPlayerId is not a player in this match" },
        { status: 400 }
      );
    }

    // Derive winningSide from type if not explicitly provided
    const currentGameSnap = match.games[match.games.length - 1];
    const servSide = currentGameSnap?.servingSide;
    const nonServSide: "team1" | "team2" = servSide === "team1" ? "team2" : "team1";

    const typeImpliesServer = ["ace", "winner", "unforced_error_receiver"].includes(type);
    const typeImpliesReceiver = ["return_winner", "good_return", "double_fault", "unforced_error_server"].includes(type);
    const winningSide: "team1" | "team2" =
      clientWinningSide ??
      (typeImpliesServer ? servSide : typeImpliesReceiver ? nonServSide : null);

    if (!winningSide) {
      return NextResponse.json({ error: "Cannot determine winningSide from type — provide it explicitly" }, { status: 400 });
    }

    const gameType = match.gameType ?? "mens_singles";

    // Always update scoredBy — implicit handover when a new user logs a point
    match.scoredBy = userId as unknown as typeof match.scoredBy;

    // Current game
    const currentGame = match.games[match.games.length - 1];
    if (!currentGame || currentGame.isComplete) {
      return NextResponse.json({ error: "No active game found" }, { status: 400 });
    }

    const servingSide = currentGame.servingSide;
    const servingPlayerId = currentGame.servingPlayer.toString();

    // ── Mixed doubles final-game serving rule ──────────────────────────────
    if (gameType === "mixed_doubles" && receiverPlayerId) {
      const isMatchPoint =
        (winningSide === "team1" && match.team1GamesWon === match.gamesTarget - 1) ||
        (winningSide === "team2" && match.team2GamesWon === match.gamesTarget - 1);

      if (isMatchPoint) {
        const server = await Player.findById(servingPlayerId).select("gender").lean();
        const receiver = await Player.findById(receiverPlayerId).select("gender").lean();

        if (server && receiver) {
          const err = validateMixedDoublesServingRule({
            gameType,
            isMatchPoint: true,
            serverGender: server.gender ?? "male",
            targetReceiverGender: receiver.gender ?? "male",
          });
          if (err) return NextResponse.json({ error: err }, { status: 422 });
        }
      }
    }

    // ── Power point activation ─────────────────────────────────────────────
    const nonServingSide: "team1" | "team2" = servingSide === "team1" ? "team2" : "team1";
    if (activatePowerPoint) {
      if (currentGame.powerPoint.usedBySide !== null) {
        return NextResponse.json({ error: "Power point already used in this game" }, { status: 400 });
      }
      if (winningSide !== nonServingSide) {
        return NextResponse.json({ error: "Only the non-serving side can activate a power point" }, { status: 400 });
      }
      currentGame.powerPoint.usedBySide = nonServingSide;
      currentGame.powerPoint.activatedAtPoint = currentGame.points.length + 1;
    }

    // ── Break point detection (before scoring) ────────────────────────────
    const wasBreakPoint = isBreakPoint(currentGame);

    // ── Score the point ───────────────────────────────────────────────────
    const rawPointsEarned = pointValue(winningSide, currentGame);
    if (winningSide === "team1") {
      currentGame.team1RawPoints += rawPointsEarned;
    } else {
      currentGame.team2RawPoints += rawPointsEarned;
    }

    // Mark power point consumed after it's been used
    if (
      currentGame.powerPoint.usedBySide === winningSide &&
      !currentGame.powerPoint.consumed &&
      rawPointsEarned === 2
    ) {
      currentGame.powerPoint.consumed = true;
    }

    const wasBreakPointConverted = wasBreakPoint && winningSide !== servingSide;

    // Record the point
    const losingSide: "team1" | "team2" = winningSide === "team1" ? "team2" : "team1";
    const losingTeam = await TournamentTeam.findById(
      losingSide === "team1" ? match.team1 : match.team2
    ).select("players");
    const losingPlayerId =
      losingTeam?.players.find((p) => !p.isLead)?.player?.toString() ??
      losingTeam?.players[0]?.player?.toString() ??
      winningPlayerId;

    currentGame.points.push({
      pointNumber: currentGame.points.length + 1,
      servingPlayer: currentGame.servingPlayer,
      winningSide,
      winningPlayer: winningPlayerId,
      type,
      isPowerPoint: rawPointsEarned === 2,
      wasBreakPoint,
      wasBreakPointConverted,
    });

    // Stats
    if (!match.playerStats) match.playerStats = new Map();
    applyStatForPoint({
      stats: match.playerStats,
      serverId: servingPlayerId,
      winnerId: winningPlayerId,
      loserId: losingPlayerId,
      type,
      wasBreakPoint,
      wasBreakPointConverted,
      isFirstServe,
    });

    // ── Check game winner ─────────────────────────────────────────────────
    const gameWinner = checkGameWinner(
      currentGame.team1RawPoints,
      currentGame.team2RawPoints
    );

    if (gameWinner) {
      currentGame.isComplete = true;
      currentGame.winnerSide = gameWinner;

      const winningTeamId = (
        gameWinner === "team1" ? match.team1 : match.team2
      ).toString();
      currentGame.winner = gameWinner === "team1" ? match.team1 : match.team2;

      if (gameWinner === "team1") match.team1GamesWon += 1;
      else match.team2GamesWon += 1;

      // Update leaderboard totals
      await TournamentTeam.findByIdAndUpdate(winningTeamId, {
        $inc: { totalGamesWon: 1 },
      });
      const losingTeamId = (
        gameWinner === "team1" ? match.team2 : match.team1
      ).toString();
      await TournamentTeam.findByIdAndUpdate(losingTeamId, {
        $inc: { totalGamesAgainst: 1 },
      });

      // ── Check match winner ──────────────────────────────────────────────
      if (
        match.team1GamesWon >= match.gamesTarget ||
        match.team2GamesWon >= match.gamesTarget
      ) {
        const matchWinnerSide =
          match.team1GamesWon >= match.gamesTarget ? "team1" : "team2";
        match.winner = matchWinnerSide === "team1" ? match.team1 : match.team2;
        match.status = "pending_confirmation";
      } else {
        // Start next game — server rotates to the other side
        const nextServingSide: "team1" | "team2" =
          servingSide === "team1" ? "team2" : "team1";
        const nextServingTeam = await TournamentTeam.findById(
          nextServingSide === "team1" ? match.team1 : match.team2
        ).select("players");
        const nextServingPlayerId =
          nextServingTeam?.players.find((p) => p.isLead)?.player?.toString() ??
          nextServingTeam?.players[0]?.player?.toString();

        if (nextServingPlayerId) {
          match.games.push({
            gameNumber: match.games.length + 1,
            servingPlayer: new Types.ObjectId(nextServingPlayerId),
            servingSide: nextServingSide,
            team1RawPoints: 0,
            team2RawPoints: 0,
            powerPoint: { usedBySide: null, activatedAtPoint: null, consumed: false },
            points: [],
            isComplete: false,
          });
        }
      }
    }

    await match.save();
    return NextResponse.json({ match });
  } catch (err) {
    console.error("[POST /api/tournament-matches/[id]/point]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

import type { ITournamentMatch } from "@/models/TournamentMatch";
import type { Document } from "mongoose";

async function expireMatch(match: (ITournamentMatch & Document) | null) {
  if (!match) return;
  const side =
    match.team1GamesWon > match.team2GamesWon
      ? "team1"
      : match.team2GamesWon > match.team1GamesWon
      ? "team2"
      : null;

  if (side) match.winner = side === "team1" ? match.team1 : match.team2;
  match.status = "pending_confirmation";
  await match.save();
}
