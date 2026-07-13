import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Match from "@/models/Match";
import { resend } from "@/lib/resend";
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
  config?: { bestOf: number; gamesPerSet: number };
}

function getPlayerId(p: PlayerSlotSummary["player"]): string {
  return typeof p === "object" && p !== null ? p._id : String(p ?? "");
}

function buildScoreSummary(match: MatchSummary): string {
  const team1 = match.players.find((p) => p.side === "team1");
  const team2 = match.players.find((p) => p.side === "team2");
  const team1Name = team1?.name ?? "Team 1";
  const team2Name = team2?.name ?? "Team 2";

  const winner = match.winner;
  const winnerName =
    typeof winner === "object" && winner?.fullName
      ? winner.fullName
      : match.players.find(
          (p) => getPlayerId(p.player) === (typeof winner === "string" ? winner : undefined)
        )?.name ?? "Unknown";

  let scoreHtml = "";
  for (const set of match.sets ?? []) {
    scoreHtml += `<tr>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:18px;font-weight:700">${set.setNumber}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:18px;font-weight:700">${set.team1Games}</td>
      <td style="padding:6px 12px;border-bottom:1px solid #e5e5e5;text-align:center;font-size:18px;font-weight:700">${set.team2Games}</td>
    </tr>`;
  }

  const t1Id = team1 ? getPlayerId(team1.player) : "";
  const t2Id = team2 ? getPlayerId(team2.player) : "";
  const team1Sets = (match.sets ?? []).filter((s) => {
    const sw = s.winner;
    return (typeof sw === "object" && sw?._id === t1Id) || sw === t1Id;
  }).length;
  const team2Sets = (match.sets ?? []).filter((s) => {
    const sw = s.winner;
    return (typeof sw === "object" && sw?._id === t2Id) || sw === t2Id;
  }).length;

  return `
    <div style="font-family:sans-serif;max-width:520px;margin:0 auto;background:#f9f9f9;border-radius:12px;overflow:hidden;border:1px solid #e5e5e5">
      <div style="background:#16a34a;padding:24px;text-align:center">
        <h1 style="color:white;margin:0;font-size:24px">Match Result</h1>
      </div>
      <div style="padding:24px;background:white">
        <div style="text-align:center;margin-bottom:20px">
          <p style="font-size:14px;color:#666;margin:0 0 4px">Winner</p>
          <p style="font-size:28px;font-weight:800;color:#16a34a;margin:0">${winnerName}</p>
          <p style="font-size:13px;color:#999;margin:8px 0 0">
            ${team1Sets} - ${team2Sets} (sets)
          </p>
        </div>
        <div style="border-top:1px solid #e5e5e5;padding-top:16px;margin-top:16px">
          <table style="width:100%;border-collapse:collapse">
            <thead>
              <tr>
                <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:12px;text-transform:uppercase">Set</th>
                <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:12px;text-transform:uppercase">${team1Name}</th>
                <th style="padding:8px 12px;border-bottom:2px solid #16a34a;color:#16a34a;font-size:12px;text-transform:uppercase">${team2Name}</th>
              </tr>
            </thead>
            <tbody>
              ${scoreHtml}
            </tbody>
          </table>
        </div>
        <div style="border-top:1px solid #e5e5e5;padding-top:16px;margin-top:16px;display:flex;justify-content:space-between">
          <div style="text-align:center;flex:1">
            <p style="font-size:12px;color:#999;margin:0">${team1Name}</p>
            <p style="font-size:24px;font-weight:800;color:#05060f;margin:4px 0 0">${team1Sets}</p>
          </div>
          <div style="text-align:center;flex:1">
            <p style="font-size:12px;color:#999;margin:0">${team2Name}</p>
            <p style="font-size:24px;font-weight:800;color:#05060f;margin:4px 0 0">${team2Sets}</p>
          </div>
        </div>
      </div>
      <div style="background:#f0f0f0;padding:16px;text-align:center">
        <p style="font-size:12px;color:#999;margin:0">Sent via Tennis App</p>
      </div>
    </div>
  `;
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

    if (!checkRateLimit(`send-score:${session.user.id}:${params.id}`, 3, 10 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }

    const { opponentEmail } = await request.json();
    if (!opponentEmail) {
      return NextResponse.json(
        { error: "opponentEmail is required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const match = await Match.findById(params.id)
      .populate("players.player", "fullName")
      .populate("winner", "fullName")
      .lean();

    if (!match) {
      return NextResponse.json(
        { error: "Match not found" },
        { status: 404 }
      );
    }

    if (match.status !== "completed") {
      return NextResponse.json(
        { error: "Match is not completed" },
        { status: 400 }
      );
    }

    const matchDoc = match as unknown as MatchSummary;
    const team1 = matchDoc.players?.find((p) => p.side === "team1");
    const currentUserName =
      session.user?.name ?? team1?.name ?? "A player";

    const appUrl =
      process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";

    if (!resend) {
      console.log("[EMAIL MOCK] Score email to:", opponentEmail);
      return NextResponse.json({ success: true, mock: true });
    }

    const result = await resend.emails.send({
      from: "Tennis App <noreply@tennisapp.com>",
      to: opponentEmail,
      subject: `${currentUserName} sent you a match result!`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:24px auto">
          <p style="color:#666;margin-bottom:16px">
            ${currentUserName} shared a match result with you.
          </p>
          ${buildScoreSummary(matchDoc)}
          <div style="text-align:center;margin-top:16px">
            <a href="${appUrl}" style="display:inline-block;background:#16a34a;color:white;padding:10px 20px;border-radius:6px;text-decoration:none;font-size:14px">
              View on Tennis App
            </a>
          </div>
        </div>
      `,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error) {
    console.error("[SEND SCORE ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
