import { resend, FROM, APP_URL } from "../client";
import { tournamentCreatedEmailHtml } from "../templates/tournament-created";

export async function sendTournamentCreatedEmail(params: {
  to: string;
  recipientName: string;
  tournamentName: string;
  clubName: string;
  clubId: string;
  tournamentId: string;
  date: string;
}) {
  const tournamentUrl = `${APP_URL}/club/${params.clubId}/tournament/${params.tournamentId}`;
  if (!resend) {
    console.log("[EMAIL MOCK] tournament-created →", params.to, params.tournamentName);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `Tournament "${params.tournamentName}" created 🎾`,
    html: tournamentCreatedEmailHtml({
      recipientName: params.recipientName,
      tournamentName: params.tournamentName,
      clubName: params.clubName,
      date: params.date,
      tournamentUrl,
      appUrl: APP_URL,
    }),
  });
}
