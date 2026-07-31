import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";
import Player from "@/models/Player";
import User from "@/models/User";
import { sendClubOwnerEmail } from "@/lib/email";

// POST /api/clubs — create a new club
export async function POST(request: Request) {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { name, description } = await request.json();
    if (!name?.trim()) {
      return NextResponse.json({ error: "Club name is required" }, { status: 400 });
    }

    await connectToDatabase();

    const existing = await Club.findOne({ name: name.trim() });
    if (existing) {
      return NextResponse.json({ error: "A club with this name already exists" }, { status: 409 });
    }

    const club = await Club.create({
      name: name.trim(),
      description: description?.trim(),
      adminUser: userId,
      plan: "free",
      subscriptionStatus: "trial",
      members: [],
    });

    // Sync the creator's Player record so homeClub points to this club
    await Player.findOneAndUpdate(
      { userRef: userId },
      { homeClub: club._id }
    );

    const owner = await User.findById(userId).select("email name").lean();
    if (owner?.email) {
      sendClubOwnerEmail({
        to: owner.email,
        ownerName: owner.name ?? "there",
        clubName: club.name,
        clubId: club._id.toString(),
      }).catch(() => {});
    }

    return NextResponse.json({ club }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/clubs]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// GET /api/clubs?search=name — search clubs
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") ?? "";

    await connectToDatabase();

    const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const filter = escaped
      ? { name: { $regex: escaped, $options: "i" } }
      : {};

    const clubs = await Club.find(filter)
      .select("name description plan subscriptionStatus members")
      .limit(20)
      .lean();

    return NextResponse.json({ clubs });
  } catch (err) {
    console.error("[GET /api/clubs]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
