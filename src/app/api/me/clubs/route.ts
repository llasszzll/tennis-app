import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import { Club } from "@/models/Club";

// GET /api/me/clubs — returns clubs the current user admins or manages
export async function GET() {
  try {
    const session = await auth();
    const userId = session?.user?.id;
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const clubs = await Club.find({
      $or: [{ adminUser: userId }, { managers: userId }],
    })
      .select("_id name subscriptionStatus plan")
      .lean();

    return NextResponse.json({ clubs });
  } catch (err) {
    console.error("[GET /api/me/clubs]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
