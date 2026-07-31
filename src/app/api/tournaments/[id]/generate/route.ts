import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Tournament } from "@/models/Tournament";
import { TournamentMatch } from "@/models/TournamentMatch";
import { Club } from "@/models/Club";
import { generateRoundRobin } from "@/lib/tournament-engine";

// POST /api/tournaments/[id]/generate — generate round-robin match schedule
export async function POST(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const tournament = await Tournament.findById(params.id);
    if (!tournament) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });

    const club = await Club.findById(tournament.club);
    const isAdmin = club?.adminUser.toString() === userId;
    const isManager = club?.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    if (tournament.teams.length < 2) {
      return NextResponse.json({ error: "At least 2 teams are required to generate a schedule" }, { status: 400 });
    }

    if (tournament.matches.length > 0) {
      return NextResponse.json({ error: "Schedule already generated. Delete existing matches first." }, { status: 409 });
    }

    const teamIds = tournament.teams.map((t) => t.toString());
    const basePairings = generateRoundRobin(teamIds);
    const roundsPerGameType = basePairings.length;

    const allMatchDocs: object[] = [];
    for (let i = 0; i < tournament.gameTypes.length; i++) {
      const gt = tournament.gameTypes[i];
      const roundOffset = i * roundsPerGameType;
      for (const p of basePairings) {
        allMatchDocs.push({
          tournament: tournament._id,
          team1: p.team1,
          team2: p.team2,
          round: roundOffset + p.round,
          gameType: gt,
          gamesTarget: 4,
          status: "scheduled",
        });
      }
    }

    const matchDocs = await TournamentMatch.insertMany(allMatchDocs);

    tournament.matches = matchDocs.map((m) => m._id);
    tournament.status = "active";
    await tournament.save();

    return NextResponse.json({
      message: `Generated ${matchDocs.length} matches`,
      matches: matchDocs,
    });
  } catch (err) {
    console.error("[POST /api/tournaments/[id]/generate]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
