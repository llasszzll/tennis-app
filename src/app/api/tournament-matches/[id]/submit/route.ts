import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { TournamentMatch } from "@/models/TournamentMatch";

/**
 * POST /api/tournament-matches/[id]/submit
 * Body: { team1Games: number, team2Games: number }
 *
 * Submits the final score for confirmation by both team leads.
 * The actual game scores from the live match are authoritative;
 * this endpoint just moves the match to pending_confirmation
 * and records who initiated the submission.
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

    if (match.status === "completed") {
      return NextResponse.json({ error: "Match is already completed" }, { status: 400 });
    }

    match.scoredBy = userId as unknown as typeof match.scoredBy;
    match.status = "pending_confirmation";
    match.team1Confirmed = false;
    match.team2Confirmed = false;
    await match.save();

    return NextResponse.json({
      message: "Score submitted. Both team leads must now confirm in their accounts.",
      match,
    });
  } catch (err) {
    console.error("[POST /api/tournament-matches/[id]/submit]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
