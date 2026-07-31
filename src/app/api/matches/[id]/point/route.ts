import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Match from "@/models/Match";
import Player from "@/models/Player";
import mongoose from "mongoose";

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { winnerId, isDoubleFault = false } = await request.json();
    if (!winnerId) {
      return NextResponse.json(
        { error: "winnerId is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const match = await Match.findById(params.id);
    if (!match) {
      return NextResponse.json(
        { error: "Match not found" },
        { status: 404 }
      );
    }

    if (match.status !== "in_progress") {
      return NextResponse.json(
        { error: "Match is not in progress" },
        { status: 400 }
      );
    }

    const LOCK_MS = 90_000;
    if (match.scoredBy && match.scoredBy.toString() !== session.user.id) {
      const lockedAt = match.scorerLockedAt;
      if (lockedAt && Date.now() - lockedAt.getTime() < LOCK_MS) {
        return NextResponse.json(
          { error: "Another scorer is currently active. Please wait." },
          { status: 409 }
        );
      }
    }

    const winnerSlot = match.players.find(
      (p) => p.player.toString() === winnerId
    );
    if (!winnerSlot) {
      return NextResponse.json(
        { error: "Player is not part of this match" },
        { status: 400 }
      );
    }

    const winnerSide = winnerSlot.side as "team1" | "team2";
    const team1Id = match.players.find(
      (p) => p.side === "team1"
    )!.player.toString();
    const team2Id = match.players.find(
      (p) => p.side === "team2"
    )!.player.toString();

    const setIndex = match.currentSet;
    const currentSet = match.sets[setIndex];

    let currentGame:
      | (typeof match.sets)[0]["games"][0]
      | undefined;

    if (
      currentSet.games.length === 0 ||
      currentSet.games[currentSet.games.length - 1].winner
    ) {
      const newGameNumber = currentSet.games.length + 1;
      currentSet.games.push({
        gameNumber: newGameNumber,
        server: match.currentServer,
        points: [],
        isTiebreak: false,
      });
      match.currentGame = newGameNumber;
      currentGame = currentSet.games[currentSet.games.length - 1];
    } else {
      currentGame = currentSet.games[currentSet.games.length - 1];
    }

    const team1Points = currentGame.points.filter(
      (p) => p.winner.toString() === team1Id
    ).length;
    const team2Points = currentGame.points.filter(
      (p) => p.winner.toString() === team2Id
    ).length;

    const pointNumber = currentGame.points.length + 1;
    currentGame.points.push({
      winner: new mongoose.Types.ObjectId(winnerId),
      isDoubleFault,
      pointNumber,
    });

    const newTeam1Points =
      winnerSide === "team1" ? team1Points + 1 : team1Points;
    const newTeam2Points =
      winnerSide === "team2" ? team2Points + 1 : team2Points;

    let gameWinnerId: string | null = null;
    if (newTeam1Points >= 4 || newTeam2Points >= 4) {
      if (Math.abs(newTeam1Points - newTeam2Points) >= 2) {
        gameWinnerId = winnerSide === "team1" ? team1Id : team2Id;
      }
    }

    if (gameWinnerId) {
      currentGame.winner = new mongoose.Types.ObjectId(gameWinnerId);

      if (winnerSide === "team1") {
        currentSet.team1Games += 1;
      } else {
        currentSet.team2Games += 1;
      }

      const { gamesPerSet } = match.config;
      const team1Games = currentSet.team1Games;
      const team2Games = currentSet.team2Games;

      let setWinnerId: string | null = null;
      if (team1Games >= gamesPerSet || team2Games >= gamesPerSet) {
        if (Math.abs(team1Games - team2Games) >= 2) {
          setWinnerId = team1Games > team2Games ? team1Id : team2Id;
        }
      }

      if (setWinnerId) {
        currentSet.winner = new mongoose.Types.ObjectId(setWinnerId);

        const setsToWin = Math.ceil(match.config.bestOf / 2);
        const team1Sets = match.sets.filter(
          (s) => s.winner?.toString() === team1Id
        ).length;
        const team2Sets = match.sets.filter(
          (s) => s.winner?.toString() === team2Id
        ).length;

        const newTeam1Sets =
          setWinnerId === team1Id ? team1Sets : team1Sets;
        const newTeam2Sets =
          setWinnerId === team2Id ? team2Sets : team2Sets;

        if (
          newTeam1Sets >= setsToWin ||
          newTeam2Sets >= setsToWin
        ) {
          match.winner = new mongoose.Types.ObjectId(setWinnerId);
          match.status = "completed";
          match.endTime = new Date();

          const winnerPlayers = match.players.filter(
            (p) => p.side === (setWinnerId === team1Id ? "team1" : "team2")
          );
          const loserPlayers = match.players.filter(
            (p) => p.side === (setWinnerId === team1Id ? "team2" : "team1")
          );

          await Player.updateMany(
            { _id: { $in: winnerPlayers.map((p) => p.player) } },
            { $inc: { "stats.wins": 1 } }
          );
          await Player.updateMany(
            { _id: { $in: loserPlayers.map((p) => p.player) } },
            { $inc: { "stats.losses": 1 } }
          );
        } else {
          match.sets.push({
            setNumber: match.sets.length + 1,
            games: [],
            team1Games: 0,
            team2Games: 0,
          });
          match.currentSet = match.sets.length - 1;
          match.currentGame = 0;
        }
      }
    }

    if (gameWinnerId) {
      const currentIdx = match.servingOrder.findIndex(
        (s) => s.toString() === match.currentServer.toString()
      );
      const nextIdx = (currentIdx + 1) % match.servingOrder.length;
      match.currentServer = match.servingOrder[nextIdx];
    }

    match.scoredBy = new mongoose.Types.ObjectId(session.user.id) as unknown as typeof match.scoredBy;
    match.scorerLockedAt = new Date();
    match.markModified("sets");
    await match.save();

    if (isDoubleFault) {
      const faulterId = match.players.find(
        (p) => p.player.toString() !== winnerId
      )!.player;
      await Player.findByIdAndUpdate(faulterId, {
        $inc: { "stats.totalDoubleFaults": 1 },
      });
    }

    const updatedMatch = await Match.findById(params.id)
      .populate("players.player", "fullName")
      .populate("currentServer", "fullName")
      .populate("winner", "fullName")
      .lean();

    return NextResponse.json({ match: updatedMatch });
  } catch (error) {
    console.error("[SCORE POINT ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
