import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";
import { Tournament } from "@/models/Tournament";

// POST /api/tournament-matches/[id]/start — begin the match timer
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

    if (match.status !== "scheduled") {
      return NextResponse.json({ error: "Match has already started or is completed" }, { status: 400 });
    }

    const tournament = await Tournament.findById(match.tournament);
    const timerMinutes = tournament?.timerMinutes ?? 60;

    const { servingPlayerId, servingSide } = await request.json();
    if (!servingPlayerId || !servingSide) {
      return NextResponse.json({ error: "servingPlayerId and servingSide are required" }, { status: 400 });
    }

    const now = new Date();
    match.startTime = now;
    match.timerExpiresAt = new Date(now.getTime() + timerMinutes * 60 * 1000);
    match.status = "in_progress";

    // Start the first game
    match.games.push({
      gameNumber: 1,
      servingPlayer: servingPlayerId,
      servingSide,
      team1RawPoints: 0,
      team2RawPoints: 0,
      powerPoint: { usedBySide: null, activatedAtPoint: null, consumed: false },
      points: [],
      isComplete: false,
    });

    await match.save();
    return NextResponse.json({ match });
  } catch (err) {
    console.error("[POST /api/tournament-matches/[id]/start]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
