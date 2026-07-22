import { wrapEmail } from "./shared";

export function clubInviteEmailHtml(params: {
  clubName: string;
  registerUrl: string;
  appUrl: string;
}): string {
  const { clubName, registerUrl, appUrl } = params;
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 8px">Club invitation 🏆</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">
      You&rsquo;ve been invited to join <strong>${clubName}</strong> on TennisScore.
    </p>
    <div style="text-align:center;margin:0 0 20px">
      <a href="${registerUrl}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Create account &amp; join club
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#aaa;margin:0">Sent via TennisScore.</p>
  `, appUrl);
}
