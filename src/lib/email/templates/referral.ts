import { wrapEmail } from "./shared";

export function referralEmailHtml(params: { senderName: string; referralUrl: string; appUrl: string }): string {
  const { senderName, referralUrl, appUrl } = params;
  return wrapEmail(`
    <div style="background:#f0fdf4;border-left:4px solid #16a34a;padding:16px;border-radius:0 8px 8px 0;margin:0 0 20px">
      <p style="font-size:16px;color:#333;margin:0;font-style:italic">
        &ldquo;${senderName} is using TennisScore to score tennis matches in real time.&rdquo;
      </p>
    </div>
    <p style="color:#555;font-size:15px;margin:0 0 16px">Track every point, see your stats grow, and share live scores with anyone.</p>
    <table style="width:100%;border-collapse:collapse;margin:0 0 24px">
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#333">📊&nbsp;&nbsp;Automatic match statistics</td>
      </tr>
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#333">⚡&nbsp;&nbsp;Live point-by-point scoring</td>
      </tr>
      <tr>
        <td style="padding:8px 0;font-size:14px;color:#333">📤&nbsp;&nbsp;Share results instantly</td>
      </tr>
    </table>
    <div style="text-align:center;margin:0 0 16px">
      <a href="${referralUrl}" style="display:inline-block;background:#16a34a;color:white;padding:13px 32px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
        Create your free account
      </a>
    </div>
    <p style="text-align:center;font-size:11px;color:#aaa;margin:0">No credit card required.</p>
  `, appUrl);
}
