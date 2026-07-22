import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";

// GET /api/clubs/[id]
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const club = await Club.findById(params.id)
      .populate({ path: "members.player", select: "fullName inviteEmail" })
      .lean();

    if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });
    return NextResponse.json({ club });
  } catch (err) {
    console.error("[GET /api/clubs/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// PATCH /api/clubs/[id] — update name, description, plan (admin only)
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
    const club = await Club.findById(params.id);
    if (!club) return NextResponse.json({ error: "Club not found" }, { status: 404 });

    if (club.adminUser.toString() !== userId) {
      return NextResponse.json({ error: "Only the club admin can update club details" }, { status: 403 });
    }

    const updates = await request.json();
    const allowed = ["name", "description", "plan", "subscriptionStatus", "subscriptionExpiresAt"];
    for (const key of allowed) {
      if (updates[key] !== undefined) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        (club as any)[key] = updates[key];
      }
    }
    await club.save();

    return NextResponse.json({ club });
  } catch (err) {
    console.error("[PATCH /api/clubs/[id]]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
