import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";

export const dynamic = "force-dynamic";
import { connectToDatabase } from "@/lib/mongodb";
import Match from "@/models/Match";
import Player from "@/models/Player";

export async function POST(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { playerNames, isDoubles, config } = await request.json();

    if (!playerNames || playerNames.length < 2) {
      return NextResponse.json(
        { error: "At least 2 players required" },
        { status: 400 }
      );
    }

    if (!config?.bestOf || !config?.gamesPerSet) {
      return NextResponse.json(
        { error: "Match configuration required" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const playerRecords = await Promise.all(
      playerNames.map(async (p: { name: string; side: string }) => {
        const player = await Player.findOneAndUpdate(
          { fullName: p.name.trim(), userRef: session.user!.id },
          { $setOnInsert: { fullName: p.name.trim(), userRef: session.user!.id } },
          { upsert: true, new: true }
        );

        return {
          player: player._id,
          name: p.name.trim(),
          side: p.side,
        };
      })
    );

    const playerIds = playerRecords.map((p) => p.player);
    const currentServer = playerIds[0];

    const match = await Match.create({
      players: playerRecords,
      isDoubles: isDoubles || false,
      config: {
        bestOf: config.bestOf,
        gamesPerSet: config.gamesPerSet,
        tiebreakAt: config.gamesPerSet === 4 ? 4 : 6,
      },
      sets: [
        {
          setNumber: 1,
          games: [],
          team1Games: 0,
          team2Games: 0,
        },
      ],
      currentSet: 0,
      currentGame: 0,
      servingOrder: playerIds,
      currentServer: currentServer,
      status: "in_progress",
      createdBy: session.user.id,
      startTime: new Date(),
    });

    return NextResponse.json({ matchId: match._id }, { status: 201 });
  } catch (error) {
    console.error("[CREATE MATCH ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const playerId = searchParams.get("player");

    let query: object;
    if (playerId) {
      const ownedPlayer = await Player.findOne({
        _id: playerId,
        userRef: session.user.id,
      }).select("_id").lean();
      if (!ownedPlayer) {
        return NextResponse.json({ error: "Player not found" }, { status: 404 });
      }
      query = { "players.player": playerId };
    } else {
      query = { createdBy: session.user.id };
    }

    const matches = await Match.find(query)
      .populate("players.player", "fullName stats")
      .populate("winner", "fullName")
      .sort({ createdAt: -1 })
      .limit(20)
      .lean();

    return NextResponse.json({ matches });
  } catch (error) {
    console.error("[GET MATCHES ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
