import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentTeam } from "@/models/TournamentTeam";

// GET /api/tournaments/[id]/leaderboard — teams sorted by gamesWon desc
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const teams = await TournamentTeam.find({ tournament: params.id })
      .populate({ path: "players.player", select: "fullName" })
      .sort({ totalGamesWon: -1, totalGamesAgainst: 1 })
      .lean();

    return NextResponse.json({ leaderboard: teams });
  } catch (err) {
    console.error("[GET /api/tournaments/[id]/leaderboard]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
