import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Player from "@/models/Player";
import Match from "@/models/Match";

export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const player = await Player.findById(params.id)
      .select("-inviteToken -inviteEmail")
      .lean();
    if (!player) {
      return NextResponse.json({ error: "Player not found" }, { status: 404 });
    }

    const matches = await Match.find({ "players.player": params.id })
      .populate("players.player", "fullName")
      .populate("winner", "fullName")
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    // Compute setsWon / setsLost from match data since the engine never increments them
    let setsWon = 0;
    let setsLost = 0;
    for (const m of matches) {
      if (m.status !== "completed") continue;
      for (const set of m.sets) {
        if (!set.winner) continue;
        if (set.winner.toString() === params.id) setsWon++;
        else setsLost++;
      }
    }

    return NextResponse.json({ player, matches, setsWon, setsLost });
  } catch (error) {
    console.error("[GET PLAYER ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
