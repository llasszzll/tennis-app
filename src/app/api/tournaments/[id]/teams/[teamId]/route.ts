import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Tournament } from "@/models/Tournament";
import { TournamentTeam } from "@/models/TournamentTeam";
import { Club } from "@/models/Club";

// DELETE /api/tournaments/[id]/teams/[teamId]
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string; teamId: string } }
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

    if (tournament.status === "active") {
      return NextResponse.json({ error: "Cannot remove teams from an active tournament" }, { status: 400 });
    }

    const club = await Club.findById(tournament.club);
    const isAdmin = club?.adminUser.toString() === userId;
    const isManager = club?.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    await TournamentTeam.findByIdAndDelete(params.teamId);
    tournament.teams = tournament.teams.filter((t) => t.toString() !== params.teamId);
    await tournament.save();

    return NextResponse.json({ message: "Team removed" });
  } catch (err) {
    console.error("[DELETE /api/tournaments/[id]/teams/[teamId]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/tournaments/[id]/teams/[teamId] — update players or lead
export async function PATCH(
  request: Request,
  { params }: { params: { id: string; teamId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const team = await TournamentTeam.findById(params.teamId);
    if (!team) return NextResponse.json({ error: "Team not found" }, { status: 404 });

    const updates = await request.json();
    if (updates.name !== undefined) team.name = updates.name;
    if (updates.players !== undefined) team.players = updates.players;
    await team.save();

    return NextResponse.json({ team });
  } catch (err) {
    console.error("[PATCH /api/tournaments/[id]/teams/[teamId]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
