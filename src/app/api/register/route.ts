import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Player from "@/models/Player";
import { checkRateLimit } from "@/lib/rate-limit";
import { sendWelcomeEmail } from "@/lib/email";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for") ?? "unknown";
    if (!checkRateLimit(`register:${ip}`, 10, 60 * 60 * 1000)) {
      return NextResponse.json({ error: "Too many requests. Try again later." }, { status: 429 });
    }

    const { email, password, name, surname, username, inviteToken } = await request.json();

    if (!email || !password || !name || !surname) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    if (username && !/^[a-z0-9_]{3,20}$/.test(username.toLowerCase())) {
      return NextResponse.json({ error: "Username must be 3–20 chars, letters/numbers/underscore only" }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "Password must be at least 6 characters" },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return NextResponse.json({ error: "Email already in use" }, { status: 409 });
    }

    if (username) {
      const existingUsername = await User.findOne({ username: username.toLowerCase() });
      if (existingUsername) {
        return NextResponse.json({ error: "Username already taken" }, { status: 409 });
      }
    }

    const user = await User.create({
      email,
      password,
      name,
      surname,
      ...(username ? { username: username.toLowerCase() } : {}),
    });

    let playerRef = null;

    if (inviteToken) {
      const existingPlayer = await Player.findOne({ inviteToken, inviteAccepted: false });
      if (existingPlayer) {
        existingPlayer.userRef = user._id;
        existingPlayer.inviteAccepted = true;
        existingPlayer.inviteToken = undefined;
        await existingPlayer.save();
        playerRef = existingPlayer._id;
      }
    }

    if (!playerRef) {
      const player = await Player.create({
        userRef: user._id,
        fullName: `${name} ${surname}`,
      });
      playerRef = player._id;
    }

    user.playerRef = playerRef;
    await user.save();

    sendWelcomeEmail({ to: email, name }).catch(() => {});

    return NextResponse.json(
      {
        success: true,
        user: {
          id: user._id,
          email: user.email,
          name: user.name,
          surname: user.surname,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[REGISTER ERROR]", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
