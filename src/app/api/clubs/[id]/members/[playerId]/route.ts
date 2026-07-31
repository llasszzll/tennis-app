import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";

// DELETE /api/clubs/[id]/members/[playerId]
export async function DELETE(
  _request: Request,
  { params }: { params: { id: string; playerId: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();
    const club = await Club.findById(params.id);
    if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });

    const userId = session.user?.id;
    const isAdmin = club.adminUser.toString() === userId;
    const isManager = club.managers.some((m) => m.toString() === userId);
    if (!isAdmin && !isManager) {
      return NextResponse.json({ error: "Only club admins or managers can remove members" }, { status: 403 });
    }

    const before = club.members.length;
    club.members = club.members.filter(
      (m) => m.player.toString() !== params.playerId
    );

    if (club.members.length === before) {
      return NextResponse.json({ error: "Member not found" }, { status: 404 });
    }

    await club.save();
    return NextResponse.json({ message: "Member removed" });
  } catch (err) {
    console.error("[DELETE /api/clubs/[id]/members/[playerId]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
