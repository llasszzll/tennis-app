import { wrapEmail } from "./shared";

export function clubOwnerEmailHtml(params: {
  ownerName: string;
  clubName: string;
  clubUrl: string;
  appUrl: string;
}): string {
  const { ownerName, clubName, clubUrl, appUrl } = params;
  return wrapEmail(`
    <h1 style="font-size:22px;font-weight:900;color:#111;margin:0 0 6px">You&rsquo;re a club owner! 🏆</h1>
    <p style="color:#555;font-size:15px;margin:0 0 20px">Congratulations, ${ownerName}. Your club is ready on TennisScore.</p>
    <div style="background:#f9f9f9;border:1px solid #e5e5e5;border-radius:10px;padding:16px;margin:0 0 20px">
      <p style="margin:0 0 6px;font-size:13px;color:#888;text-transform:uppercase;letter-spacing:0.5px">Club</p>
      <p style="margin:0;font-size:18px;font-weight:800;color:#111">🏟&nbsp;${clubName}</p>
      <span style="display:inline-block;margin-top:8px;background:#dcfce7;color:#16a34a;font-size:11px;font-weight:700;padding:3px 10px;border-radius:99px;text-transform:uppercase">Trial Active</span>
    </div>
    <p style="color:#555;font-size:14px;margin:0 0 10px;font-weight:600">Next steps:</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 24px">
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">1.&nbsp;&nbsp;Invite members to your club</td>
      </tr>
      <tr>
        <td style="padding:8px 0;border-bottom:1px solid #f0f0f0;font-size:14px;color:#333">2.&nbsp;&nbsp;Create a tournament</td>
      </tr>
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#333">3.&nbsp;&nbsp;Enable live score sharing</td>
      </tr>
    </table>
    <div style="text-align:center">
      <a href="${clubUrl}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Manage ${clubName}
      </a>
    </div>
  `, appUrl);
}
