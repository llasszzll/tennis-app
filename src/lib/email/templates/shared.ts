export function wrapEmail(content: string, appUrl: string): string {
  return `
    <div style="font-family:sans-serif;background:#f4f4f4;padding:32px 16px;min-height:100vh">
      <div style="max-width:520px;margin:0 auto">
        <div style="background:#16a34a;padding:20px 24px;border-radius:12px 12px 0 0;text-align:center">
          <span style="color:white;font-size:22px;font-weight:900;letter-spacing:-0.5px">🎾 TennisScore</span>
        </div>
        <div style="background:white;border:1px solid #e5e5e5;border-top:none;padding:28px 24px;border-radius:0 0 12px 12px">
          ${content}
        </div>
        <div style="text-align:center;padding:16px 0">
          <p style="font-size:11px;color:#aaa;margin:0">
            © TennisScore &nbsp;·&nbsp;
            <a href="${appUrl}/unsubscribe" style="color:#aaa;text-decoration:underline">Unsubscribe</a>
          </p>
        </div>
      </div>
    </div>
  `;
}
