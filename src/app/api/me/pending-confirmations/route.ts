import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Player from "@/models/Player";
import { TournamentTeam } from "@/models/TournamentTeam";
import { TournamentMatch } from "@/models/TournamentMatch";

/**
 * GET /api/me/pending-confirmations
 * Returns tournament matches where the current user is a team lead
 * and status is pending_confirmation but their side hasn't confirmed yet.
 */
export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const player = await Player.findOne({ userRef: userId }).select("_id").lean();
    if (!player) return NextResponse.json({ matches: [] });

    const pid = player._id.toString();

    // Find teams where this player is a lead
    const leadTeams = await TournamentTeam.find({
      players: { $elemMatch: { player: pid, isLead: true } },
    }).select("_id").lean();

    if (leadTeams.length === 0) return NextResponse.json({ matches: [] });

    const teamIds = leadTeams.map((t) => t._id.toString());

    // Find pending matches for team1 or team2 where that side hasn't confirmed
    const matches = await TournamentMatch.find({
      status: "pending_confirmation",
      $or: [
        { team1: { $in: teamIds }, team1Confirmed: false },
        { team2: { $in: teamIds }, team2Confirmed: false },
      ],
    })
      .select("_id tournament team1 team2 team1GamesWon team2GamesWon gameType team1Confirmed team2Confirmed")
      .populate({ path: "team1", select: "name" })
      .populate({ path: "team2", select: "name" })
      .populate({ path: "tournament", select: "name club" })
      .lean();

    // Annotate each match with which side this player is on
    const annotated = matches.map((m) => {
      const t1Raw = m.team1 as unknown as { _id: { toString(): string } } | string;
      const t1Id = typeof t1Raw === "object" ? t1Raw._id?.toString() : t1Raw;
      const mySide = teamIds.includes(t1Id ?? "") ? "team1" : "team2";
      return { ...m, mySide };
    });

    return NextResponse.json({ matches: annotated });
  } catch (err) {
    console.error("[GET /api/me/pending-confirmations]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
