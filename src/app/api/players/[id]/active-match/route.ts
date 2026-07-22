import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentTeam } from "@/models/TournamentTeam";
import { TournamentMatch } from "@/models/TournamentMatch";
import { Tournament } from "@/models/Tournament";

/**
 * GET /api/players/[id]/active-match?clubId=[clubId]
 * Finds the player's current scheduled or in-progress tournament match.
 * Used by the QR scan redirect page to route directly to the scoring UI.
 */
export async function GET(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const { searchParams } = new URL(request.url);
    const clubId = searchParams.get("clubId");

    await connectToDatabase();

    // Find all teams that include this player
    const teams = await TournamentTeam.find({ "players.player": params.id }).select("_id tournament").lean();
    if (teams.length === 0) return NextResponse.json({ match: null });

    const teamIds = teams.map((t) => t._id.toString());
    const tournamentIds = teams.map((t) => t.tournament.toString());

    // If clubId provided, narrow to tournaments for that club
    let eligibleTournamentIds = tournamentIds;
    if (clubId) {
      const clubTournaments = await Tournament.find({ club: clubId, _id: { $in: tournamentIds } }).select("_id").lean();
      eligibleTournamentIds = clubTournaments.map((t) => t._id.toString());
    }

    // Find an active/scheduled match for these teams
    const match = await TournamentMatch.findOne({
      tournament: { $in: eligibleTournamentIds },
      status: { $in: ["scheduled", "in_progress"] },
      $or: [{ team1: { $in: teamIds } }, { team2: { $in: teamIds } }],
    })
      .select("_id tournament team1 team2 status")
      .populate({ path: "tournament", select: "club" })
      .lean();

    if (!match) return NextResponse.json({ match: null });

    const tournament = match.tournament as unknown as { _id: string; club: string } | null;
    return NextResponse.json({
      match: {
        _id: match._id,
        tournamentId: tournament?._id,
        clubId: tournament?.club?.toString(),
        team1: match.team1,
        team2: match.team2,
        status: match.status,
      },
    });
  } catch (err) {
    console.error("[GET /api/players/[id]/active-match]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
