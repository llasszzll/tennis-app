import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { sendReferralEmail } from "@/lib/email";
import { checkRateLimit } from "@/lib/rate-limit";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!(await checkRateLimit(`referral:${session.user.id}`, 10, 60 * 60 * 1000))) {
      return NextResponse.json({ error: "Too many referrals. Try again later." }, { status: 429 });
    }

    const { email } = await request.json();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email?.trim() || !emailRegex.test(email.trim())) {
      return NextResponse.json({ error: "A valid email is required" }, { status: 400 });
    }

    const senderName = session.user.name ?? "A TennisScore player";

    await sendReferralEmail({
      to: email.trim(),
      senderName,
      senderId: session.user.id,
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[REFERRAL ERROR]", error);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
