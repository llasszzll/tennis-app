import { resend, FROM, APP_URL } from "../client";
import { referralEmailHtml } from "../templates/referral";

export async function sendReferralEmail(params: {
  to: string;
  senderName: string;
  senderId: string;
}) {
  const referralUrl = `${APP_URL}/auth/register?ref=${params.senderId}`;
  if (!resend) {
    console.log("[EMAIL MOCK] referral →", params.to, "from", params.senderName);
    return;
  }
  await resend.emails.send({
    from: FROM,
    to: params.to,
    subject: `${params.senderName} thinks you'd love TennisScore 🎾`,
    html: referralEmailHtml({ senderName: params.senderName, referralUrl, appUrl: APP_URL }),
  });
}
