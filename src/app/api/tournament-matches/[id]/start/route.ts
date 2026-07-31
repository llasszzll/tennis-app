import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";
import { TournamentTeam } from "@/models/TournamentTeam";
import { Tournament } from "@/models/Tournament";
import { Club } from "@/models/Club";
import Player from "@/models/Player";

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

    // Verify caller is a club admin, manager, or team member
    const tournamentDoc = await Tournament.findById(match.tournament).select("club timerMinutes");
    const club = tournamentDoc ? await Club.findById(tournamentDoc.club).select("adminUser managers") : null;
    const isClubAdmin =
      club?.adminUser.toString() === userId ||
      club?.managers.some((m) => m.toString() === userId);

    if (!isClubAdmin) {
      const userPlayer = await Player.findOne({ userRef: userId }).select("_id").lean();
      const pid = userPlayer?._id.toString();
      const [t1, t2] = await Promise.all([
        TournamentTeam.findById(match.team1).select("players").lean(),
        TournamentTeam.findById(match.team2).select("players").lean(),
      ]);
      const isOnTeam =
        pid &&
        (t1?.players.some((p) => p.player.toString() === pid) ||
          t2?.players.some((p) => p.player.toString() === pid));
      if (!isOnTeam) {
        return NextResponse.json(
          { error: "Only players on this match's teams or club admins may start a match" },
          { status: 403 }
        );
      }
    }

    const tournament = tournamentDoc;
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
