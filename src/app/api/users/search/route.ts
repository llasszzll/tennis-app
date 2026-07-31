import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Player from "@/models/Player";

// GET /api/users/search?username=<prefix>
export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const q = searchParams.get("username")?.trim();
    if (!q || q.length < 2) {
      return NextResponse.json({ users: [] });
    }

    await connectToDatabase();

    const users = await User.find({
      username: { $regex: `^${q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}`, $options: "i" },
    })
      .select("_id name surname username playerRef")
      .limit(10)
      .lean();

    // Fetch associated Player docs so the caller can get the player _id
    const playerIds = users.map((u) => u.playerRef).filter((id): id is NonNullable<typeof id> => id != null);
    const players = await Player.find({ _id: { $in: playerIds } })
      .select("_id fullName gender userRef")
      .lean();
    const playerMap = new Map(players.map((p) => [p._id.toString(), p]));

    const results = users.map((u) => ({
      userId: u._id.toString(),
      name: u.name,
      surname: u.surname,
      username: u.username,
      player: u.playerRef ? playerMap.get(u.playerRef.toString()) ?? null : null,
    }));

    return NextResponse.json({ users: results });
  } catch (err) {
    console.error("[GET /api/users/search]", err);
    return NextResponse.json({ error: "Internal server error" }, { status: 500 });
  }
}
