import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";
import Player from "@/models/Player";
import { sendClubInviteEmail } from "@/lib/email";
import crypto from "crypto";

// POST /api/clubs/[id]/members — add player by playerId OR invite by email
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
    const club = await Club.findById(params.id);
    if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });

    const isAdmin = club.adminUser.toString() === userId;
    const isManager = club.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Only club admins or managers can add members" }, { status: 403 });
    }

    const { playerId, email, gender, role = "player" } = await request.json();

    if (playerId) {
      const player = await Player.findById(playerId);
      if (!player) return NextResponse.json({ error: "Player not found" }, { status: 404 });

      const alreadyMember = club.members.some((m) => m.player.toString() === playerId);
      if (alreadyMember) {
        return NextResponse.json({ error: "Player is already a member" }, { status: 409 });
      }

      club.members.push({ player: player._id, role, joinedAt: new Date() });
      await club.save();
      return NextResponse.json({ message: "Player added to club" });
    }

    if (email) {
      // Create a ghost player with invite token and send email
      const inviteToken = crypto.randomBytes(24).toString("hex");
      const player = await Player.create({
        fullName: email.split("@")[0],
        inviteEmail: email,
        inviteToken,
        inviteAccepted: false,
        gender,
        homeClub: club._id,
        stats: { wins: 0, losses: 0, totalDoubleFaults: 0, setsWon: 0, setsLost: 0 },
      });

      club.members.push({ player: player._id, role, joinedAt: new Date() });
      await club.save();

      await sendClubInviteEmail({ to: email, clubName: club.name, inviteToken });

      return NextResponse.json({ message: "Invitation sent", playerId: player._id });
    }

    return NextResponse.json({ error: "Provide either playerId or email" }, { status: 400 });
  } catch (err) {
    console.error("[POST /api/clubs/[id]/members]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
