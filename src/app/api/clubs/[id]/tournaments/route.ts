import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";
import { Tournament } from "@/models/Tournament";
import User from "@/models/User";
import { sendTournamentCreatedEmail } from "@/lib/email";

// GET /api/clubs/[id]/tournaments
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const tournaments = await Tournament.find({ club: params.id })
      .sort({ date: -1 })
      .lean();
    return NextResponse.json({ tournaments });
  } catch (err) {
    console.error("[GET /api/clubs/[id]/tournaments]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}

// POST /api/clubs/[id]/tournaments — create tournament (club plan required)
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
    if (!isAdmin) {
      return NextResponse.json({ error: "Only the club owner can create tournaments" }, { status: 403 });
    }

    if (club.plan !== "club" || club.subscriptionStatus !== "active") {
      if (club.subscriptionStatus !== "trial") {
        return NextResponse.json(
          { error: "A Club subscription (R30/month) is required to create tournaments" },
          { status: 402 }
        );
      }
    }

    const { name, date, gameTypes, timerMinutes } = await request.json();
    if (!name || !date || !Array.isArray(gameTypes) || gameTypes.length === 0) {
      return NextResponse.json({ error: "name, date, and gameTypes (non-empty array) are required" }, { status: 400 });
    }

    const tournament = await Tournament.create({
      club: club._id,
      name,
      date: new Date(date),
      gameTypes,
      timerMinutes: timerMinutes ?? 60,
      status: "draft",
      createdBy: userId,
    });

    const creator = await User.findById(userId).select("email name").lean();
    if (creator?.email) {
      sendTournamentCreatedEmail({
        to: creator.email,
        recipientName: creator.name ?? "there",
        tournamentName: tournament.name,
        clubName: club.name,
        clubId: club._id.toString(),
        tournamentId: tournament._id.toString(),
        date: tournament.date.toISOString(),
      }).catch(() => {});
    }

    return NextResponse.json({ tournament }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/clubs/[id]/tournaments]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
