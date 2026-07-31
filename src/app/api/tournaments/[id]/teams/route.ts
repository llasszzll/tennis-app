import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { Types } from "mongoose";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Tournament } from "@/models/Tournament";
import { TournamentTeam } from "@/models/TournamentTeam";
import { Club } from "@/models/Club";
import Player from "@/models/Player";

// POST /api/tournaments/[id]/teams — add a team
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
    const tournament = await Tournament.findById(params.id);
    if (!tournament) return NextResponse.json({ error: "Tournament not found" }, { status: 404 });

    if (tournament.status === "completed") {
      return NextResponse.json({ error: "Cannot add teams to a completed tournament" }, { status: 400 });
    }

    const club = await Club.findById(tournament.club);
    const isAdmin = club?.adminUser.toString() === userId;
    const isManager = club?.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 });
    }

    interface TeamPlayerInput {
      playerId?: string;       // existing Player _id
      name?: string;           // manual — will create a Player stub
      email?: string;          // optional email for post-match invite
      gender?: "male" | "female";
      isLead?: boolean;
    }

    const { name, players, clubId } = await request.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "Team name is required" }, { status: 400 });
    }
    if (!Array.isArray(players) || players.length === 0) {
      return NextResponse.json({ error: "At least one player is required" }, { status: 400 });
    }

    // Resolve players — link existing or create stubs for manual entries
    const resolvedPlayers: { player: Types.ObjectId; gender: "male" | "female"; isLead: boolean }[] = [];
    for (const p of players as TeamPlayerInput[]) {
      if (p.playerId) {
        const existing = await Player.findById(p.playerId).select("_id gender").lean();
        if (!existing) {
          return NextResponse.json({ error: `Player ${p.playerId} not found` }, { status: 404 });
        }
        resolvedPlayers.push({
          player: existing._id as Types.ObjectId,
          gender: (p.gender ?? existing.gender ?? "male") as "male" | "female",
          isLead: p.isLead ?? false,
        });
      } else if (p.name?.trim()) {
        const stub = await Player.create({
          fullName: p.name.trim(),
          gender: p.gender ?? "male",
          ...(p.email ? { inviteEmail: p.email, inviteToken: randomBytes(20).toString("hex") } : {}),
        });
        resolvedPlayers.push({
          player: stub._id as unknown as Types.ObjectId,
          gender: (p.gender ?? "male") as "male" | "female",
          isLead: p.isLead ?? false,
        });
      }
    }

    if (resolvedPlayers.length === 0) {
      return NextResponse.json({ error: "No valid players provided" }, { status: 400 });
    }

    const team = await TournamentTeam.create({
      tournament: tournament._id,
      club: clubId ?? tournament.club,
      name: name.trim(),
      players: resolvedPlayers,
    });

    tournament.teams.push(team._id);
    await tournament.save();

    return NextResponse.json({ team }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/tournaments/[id]/teams]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/tournaments/[id]/teams
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const teams = await TournamentTeam.find({ tournament: params.id })
      .populate({ path: "players.player", select: "fullName gender" })
      .lean();
    return NextResponse.json({ teams });
  } catch (err) {
    console.error("[GET /api/tournaments/[id]/teams]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
