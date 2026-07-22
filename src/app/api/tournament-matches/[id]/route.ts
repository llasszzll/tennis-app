import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";

// GET /api/tournament-matches/[id]
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const match = await TournamentMatch.findById(params.id)
      .populate({ path: "team1", populate: { path: "players.player", select: "fullName gender" } })
      .populate({ path: "team2", populate: { path: "players.player", select: "fullName gender" } })
      .lean();

    if (!match) return NextResponse.json({ error: "Match not found" }, { status: 404 });
    return NextResponse.json({ match });
  } catch (err) {
    console.error("[GET /api/tournament-matches/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
