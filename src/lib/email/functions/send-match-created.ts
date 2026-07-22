import { resend, FROM, APP_URL } from "../client";
import { matchCreatedEmailHtml } from "../templates/match-created";

export async function sendMatchCreatedEmail(params: {
  to: string;
  recipientName: string;
  opponentName: string;
  matchId: string;
}) {
  const matchUrl = `${APP_URL}/match/live/${params.matchId}`;
  if (!resend) {
    console.log("[EMAIL MOCK] match-created →", params.to, "vs", params.opponentName);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `Your match vs ${params.opponentName} is live 🎾`,
    html: matchCreatedEmailHtml({
      recipientName: params.recipientName,
      opponentName: params.opponentName,
      matchUrl,
      appUrl: APP_URL,
    }),
  });
}
