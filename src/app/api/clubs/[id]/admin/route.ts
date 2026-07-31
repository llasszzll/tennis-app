import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";
import { Tournament } from "@/models/Tournament";
// import { TournamentMatch } from "@/models/TournamentMatch";
// import { TournamentTeam } from "@/models/TournamentTeam";

/**
 * GET /api/clubs/[id]/admin
 * Protected: only the club adminUser or managers can access.
 * Returns club info + all tournaments with populated matches for tournament-day operations.
 */
export async function GET(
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
    const club = await Club.findById(params.id)
      .populate({ path: "members.player", select: "fullName inviteEmail gender" })
      .lean();

    if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });

    const isAdmin = club.adminUser.toString() === userId;
    const isManager = club.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Forbidden: admin or manager access required" }, { status: 403 });
    }

    // Fetch all tournaments for this club, most recent first
    const tournaments = await Tournament.find({ club: params.id })
      .sort({ date: -1 })
      .populate({ path: "teams", select: "name players totalGamesWon totalGamesAgainst" })
      .populate({
        path: "matches",
        select: "team1 team2 round gameType status team1GamesWon team2GamesWon winner timerExpiresAt team1Confirmed team2Confirmed scoredBy",
        populate: [
          { path: "team1", select: "name" },
          { path: "team2", select: "name" },
        ],
      })
      .lean();

    return NextResponse.json({ club, tournaments });
  } catch (err) {
    console.error("[GET /api/clubs/[id]/admin]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
