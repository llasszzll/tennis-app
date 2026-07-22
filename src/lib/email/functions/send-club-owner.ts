import { resend, FROM, APP_URL } from "../client";
import { clubOwnerEmailHtml } from "../templates/club-owner";

export async function sendClubOwnerEmail(params: {
  to: string;
  ownerName: string;
  clubName: string;
  clubId: string;
}) {
  const clubUrl = `${APP_URL}/club/${params.clubId}`;
  if (!resend) {
    console.log("[EMAIL MOCK] club-owner →", params.to, params.clubName);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `Your club "${params.clubName}" is ready 🏆`,
    html: clubOwnerEmailHtml({
      ownerName: params.ownerName,
      clubName: params.clubName,
      clubUrl,
      appUrl: APP_URL,
    }),
  });
}
