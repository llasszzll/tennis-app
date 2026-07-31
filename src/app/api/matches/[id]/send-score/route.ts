import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Match from "@/models/Match";
import { sendMatchScoreEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

interface SetSummary {
  setNumber: number;
  team1Games: number;
  team2Games: number;
  winner?: { _id: string; fullName: string } | string | null;
}

interface PlayerSlotSummary {
  player: { _id: string; fullName: string } | string;
  name: string;
  side: "team1" | "team2";
}

interface MatchSummary {
  _id: string;
  players: PlayerSlotSummary[];
  sets: SetSummary[];
  winner?: { _id: string; fullName: string } | string | null;
}

function getPlayerId(p: PlayerSlotSummary["player"]): string {
  return typeof p === "object" && p !== null ? p._id : String(p ?? "");
}

export async function POST(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await checkRateLimit(`send-score:${session.user.id}:${params.id}`, 3, 10 * 60 * 1000))) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }

    const { opponentEmail } = await request.json();
    if (!opponentEmail) {
      return NextResponse.json({ error: "opponentEmail is required" }, { status: 400 });
    }

    await connectToDatabase();

    const match = await Match.findById(params.id)
      .populate("players.player", "fullName")
      .populate("winner", "fullName")
      .lean();

    if (!match) {
      return NextResponse.json({ error: "Match not found" }, { status: 404 });
    }

    if (match.status !== "completed") {
      return NextResponse.json({ error: "Match is not completed" }, { status: 400 });
    }

    const matchDoc = match as unknown as MatchSummary;
    const team1 = matchDoc.players?.find((p) => p.side === "team1");
    const team2 = matchDoc.players?.find((p) => p.side === "team2");
    const senderName = session.user?.name ?? team1?.name ?? "A player";
    const team1Name = team1?.name ?? "Team 1";
    const team2Name = team2?.name ?? "Team 2";

    const t1Id = team1 ? getPlayerId(team1.player) : "";
    const t2Id = team2 ? getPlayerId(team2.player) : "";

    const sets = (matchDoc.sets ?? []).map((s) => {
      const sw = s.winner;
      const winnerId = typeof sw === "object" && sw ? sw._id : (sw as string | null | undefined);
      return {
        setNumber: s.setNumber,
        team1Games: s.team1Games,
        team2Games: s.team2Games,
        winner: winnerId === t1Id ? team1Name : winnerId === t2Id ? team2Name : null,
      };
    });

    const raw = matchDoc.winner;
    const winnerId = typeof raw === "object" && raw ? raw._id : (raw as string | null | undefined);
    const winnerName = winnerId === t1Id ? team1Name : winnerId === t2Id ? team2Name : "Unknown";

    await sendMatchScoreEmail({
      to: opponentEmail,
      senderName,
      team1Name,
      team2Name,
      sets,
      winnerName,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[SEND SCORE ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
