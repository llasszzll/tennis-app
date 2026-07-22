import { resend, FROM, APP_URL } from "../client";
import { matchScoreEmailHtml } from "../templates/match-score";

interface SetRow { setNumber: number; team1Games: number; team2Games: number; winner?: string | null }

export async function sendMatchScoreEmail(params: {
  to: string;
  senderName: string;
  team1Name: string;
  team2Name: string;
  sets: SetRow[];
  winnerName: string;
}) {
  if (!resend) {
    console.log("[EMAIL MOCK] match-score →", params.to);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `${params.senderName} sent you a match result 🎾`,
    html: matchScoreEmailHtml({
      senderName: params.senderName,
      team1Name: params.team1Name,
      team2Name: params.team2Name,
      sets: params.sets,
      winnerName: params.winnerName,
      appUrl: APP_URL,
    }),
  });
}
