import { wrapEmail } from "./shared";

export function playerInviteEmailHtml(params: {
  senderName: string;
  inviteLink: string;
  appUrl: string;
}): string {
  const { senderName, inviteLink, appUrl } = params;
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 8px">You&rsquo;re invited! 🎾</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">
      <strong>${senderName}</strong> has invited you to join <strong>TennisScore</strong> — real-time tennis match scoring and tracking.
    </p>
    <div style="text-align:center;margin:0 0 20px">
      <a href="${inviteLink}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Accept Invitation
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#aaa;margin:0">This link will expire once used. Sent via TennisScore.</p>
  `, appUrl);
}
