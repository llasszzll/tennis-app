import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import { Tournament } from "@/models/Tournament";
import { TournamentMatch } from "@/models/TournamentMatch";
import { TournamentTeam } from "@/models/TournamentTeam";

// GET /api/public/tournaments/[id]/scores — no auth required
// Returns 403 if tournament.publicSharing is false
export async function GET(
  _request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await connectToDatabase();
    const tournament = await Tournament.findById(params.id)
      .select("name date status publicSharing gameTypes")
      .lean();

    if (!tournament) {
      return NextResponse.json({ error: "Tournament not found" }, { status: 404 });
    }

    if (!tournament.publicSharing) {
      return NextResponse.json(
        { error: "Live scores are not publicly shared for this tournament" },
        { status: 403 }
      );
    }

    const matches = await TournamentMatch.find({ tournament: params.id })
      .select("team1 team2 round gameType status team1GamesWon team2GamesWon winner games scoredBy timerExpiresAt")
      .lean();

    const teamIds = Array.from(
      new Set(matches.flatMap((m) => [m.team1.toString(), m.team2.toString()]))
    );
    const teams = await TournamentTeam.find({ _id: { $in: teamIds } })
      .select("_id name")
      .lean();
    const teamMap = new Map(teams.map((t) => [t._id.toString(), t.name]));

    const matchList = matches.map((m) => {
      const lastGame = m.games[m.games.length - 1];
      const liveScore = lastGame && !lastGame.isComplete
        ? { team1Raw: lastGame.team1RawPoints, team2Raw: lastGame.team2RawPoints }
        : null;

      return {
        _id: m._id.toString(),
        round: m.round,
        gameType: m.gameType,
        status: m.status,
        team1: { id: m.team1.toString(), name: teamMap.get(m.team1.toString()) ?? "TBD" },
        team2: { id: m.team2.toString(), name: teamMap.get(m.team2.toString()) ?? "TBD" },
        team1GamesWon: m.team1GamesWon,
        team2GamesWon: m.team2GamesWon,
        winner: m.winner ? teamMap.get(m.winner.toString()) ?? null : null,
        liveScore,
        timerExpiresAt: m.timerExpiresAt ?? null,
      };
    });

    return NextResponse.json({
      tournament: {
        _id: tournament._id.toString(),
        name: tournament.name,
        date: tournament.date,
        status: tournament.status,
        gameTypes: tournament.gameTypes,
      },
      matches: matchList,
    });
  } catch (err) {
    console.error("[GET /api/public/tournaments/[id]/scores]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
