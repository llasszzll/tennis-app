import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Tournament } from "@/models/Tournament";
import { TournamentMatch } from "@/models/TournamentMatch";
import { Club } from "@/models/Club";

// GET /api/tournaments/[id]
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const tournament = await Tournament.findById(params.id)
      .populate("teams")
      .populate({ path: "matches", select: "team1 team2 round gameType status team1GamesWon team2GamesWon winner timerExpiresAt games" })
      .lean();

    if (!tournament) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    return NextResponse.json({ tournament });
  } catch (err) {
    console.error("[GET /api/tournaments/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/tournaments/[id]
export async function PATCH(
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
    const tournament = await Tournament.findById(params.id);
    if (!tournament) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });

    if (tournament.status === "completed") {
      return NextResponse.json({ error: "Cannot update a completed tournament" }, { status: 400 });
    }

    const club = await Club.findById(tournament.club);
    const isAdmin = club?.adminUser.toString() === userId;
    const isManager = club?.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    const updates = await request.json();
    const allowed = ["name", "date", "gameTypes", "timerMinutes", "status"];
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (tournament as any)[key] = updates[key];
      }
    }

    // publicSharing can only be toggled by the club owner, not managers
    if (updates.publicSharing !== undefined) {
      if (!isAdmin) {
        return NextResponse.json({ error: "Only the club owner can change public sharing" }, { status: 403 });
      }
      tournament.publicSharing = Boolean(updates.publicSharing);
    }

    await tournament.save();
    return NextResponse.json({ tournament });
  } catch (err) {
    console.error("[PATCH /api/tournaments/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
