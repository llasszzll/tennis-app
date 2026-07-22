import { resend, FROM, APP_URL } from "../client";
import { clubInviteEmailHtml } from "../templates/club-invite";

export async function sendClubInviteEmail(params: {
  to: string;
  clubName: string;
  inviteToken: string;
}) {
  const registerUrl = `${APP_URL}/auth/register?token=${params.inviteToken}`;
  if (!resend) {
    console.log("[EMAIL MOCK] club-invite →", params.to, params.clubName);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `You've been invited to join ${params.clubName} on TennisScore 🎾`,
    html: clubInviteEmailHtml({ clubName: params.clubName, registerUrl, appUrl: APP_URL }),
  });
}
