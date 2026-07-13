import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";
import { connectToDatabase } from "@/lib/mongodb";
import Player from "@/models/Player";
import User from "@/models/User";
import { resend } from "@/lib/resend";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!checkRateLimit(`invite:${session.user.id}`, 5, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many invites. Try again later." }, { status: 429 });
    }

    const { opponentName, opponentEmail } = await request.json();
    if (!opponentName?.trim() || !opponentEmail?.trim()) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }
    if (!opponentEmail.includes("@")) {
      return NextResponse.json({ error: "Enter a valid email" }, { status: 400 });
    }

    await connectToDatabase();

    // Check if they already have an account
    const existingUser = await User.findOne({ email: opponentEmail.toLowerCase().trim() });
    if (existingUser) {
      return NextResponse.json(
        { error: "This player already has an account. They can join matches directly." },
        { status: 409 }
      );
    }

    // Check for an existing pending invite to the same email
    const existingInvite = await Player.findOne({
      inviteEmail: opponentEmail.toLowerCase().trim(),
      inviteAccepted: false,
    });
    if (existingInvite) {
      return NextResponse.json({ success: true, alreadySent: true });
    }

    const token = randomBytes(32).toString("hex");
    await Player.create({
      fullName: opponentName.trim(),
      inviteToken: token,
      inviteEmail: opponentEmail.toLowerCase().trim(),
      inviteAccepted: false,
    });

    const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
    const inviteLink = `${appUrl}/auth/register?token=${token}`;
    const senderName = session.user.name ?? "A player";

    if (!resend) {
      console.log("[EMAIL MOCK] Invite email to:", opponentEmail, "link:", inviteLink);
      return NextResponse.json({ success: true, mock: true });
    }

    await resend.emails.send({
      from: "Tennis App <noreply@tennisapp.com>",
      to: opponentEmail,
      subject: `${senderName} invited you to TennisScore`,
      html: `
        <div style="font-family:sans-serif;max-width:520px;margin:24px auto">
          <div style="background:#16a34a;padding:24px;border-radius:12px 12px 0 0;text-align:center">
            <h1 style="color:white;margin:0;font-size:24px">You're invited!</h1>
          </div>
          <div style="background:white;border:1px solid #e5e5e5;border-top:none;padding:24px;border-radius:0 0 12px 12px">
            <p style="color:#444;font-size:15px;margin:0 0 16px">
              <strong>${senderName}</strong> has invited you to join <strong>TennisScore</strong> — real-time tennis match scoring and tracking.
            </p>
            <div style="text-align:center;margin:24px 0">
              <a href="${inviteLink}" style="display:inline-block;background:#16a34a;color:white;padding:12px 28px;border-radius:8px;text-decoration:none;font-size:15px;font-weight:700">
                Accept Invitation
              </a>
            </div>
            <p style="color:#999;font-size:12px;margin:16px 0 0;text-align:center">
              This link will expire once used. Sent via TennisScore.
            </p>
          </div>
        </div>
      `,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[INVITE ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
