import { resend, FROM, APP_URL } from "../client";
import { playerInviteEmailHtml } from "../templates/player-invite";

export async function sendPlayerInviteEmail(params: {
  to: string;
  senderName: string;
  inviteToken: string;
}) {
  const inviteLink = `${APP_URL}/auth/register?token=${params.inviteToken}`;
  if (!resend) {
    console.log("[EMAIL MOCK] player-invite →", params.to, "token:", params.inviteToken);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `${params.senderName} invited you to TennisScore 🎾`,
    html: playerInviteEmailHtml({ senderName: params.senderName, inviteLink, appUrl: APP_URL }),
  });
}
