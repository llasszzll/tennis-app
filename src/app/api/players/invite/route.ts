import { NextResponse } from "next/server";
import { randomBytes } from "crypto";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Player from "@/models/Player";
import User from "@/models/User";
import { sendPlayerInviteEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await checkRateLimit(`invite:${session.user.id}`, 5, 60 * 60 * 1000))) {
      return NextResponse.json({ error: "Too many invites. Try again later." }, { status: 429 });
    }

    const { opponentName, opponentEmail } = await request.json();
    if (!opponentName?.trim() || !opponentEmail?.trim()) {
      return NextResponse.json({ error: "Name and email are required" }, { status: 400 });
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(opponentEmail.trim())) {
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

    const senderName = session.user.name ?? "A player";

    await sendPlayerInviteEmail({ to: opponentEmail, senderName, inviteToken: token });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[INVITE ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
