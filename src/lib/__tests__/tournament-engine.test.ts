import {
  isBreakPoint,
  checkGameWinner,
  pointValue,
  applyStatForPoint,
  generateRoundRobin,
  validateMixedDoublesServingRule,
} from "@/lib/tournament-engine";
import type { ITournamentGame } from "@/models/TournamentMatch";

function makeGame(
  t1Raw: number,
  t2Raw: number,
  servingSide: "team1" | "team2" = "team1"
): ITournamentGame {
  return {
    gameNumber: 1,
    servingPlayer: "p1" as unknown as ITournamentGame["servingPlayer"],
    servingSide,
    team1RawPoints: t1Raw,
    team2RawPoints: t2Raw,
    powerPoint: { usedBySide: null, activatedAtPoint: null, consumed: false },
    points: [],
    isComplete: false,
  };
}

// ── isBreakPoint ─────────────────────────────────────────────────────────────
describe("isBreakPoint", () => {
  test("0-0: no break point", () => {
    expect(isBreakPoint(makeGame(0, 0, "team1"))).toBe(false);
  });

  test("0-40: break point (receiver at 3, server at 0)", () => {
    // team1 is serving, team2 has 3 raw → break point
    expect(isBreakPoint(makeGame(0, 3, "team1"))).toBe(true);
  });

  test("40-0: not a break point (server ahead)", () => {
    expect(isBreakPoint(makeGame(3, 0, "team1"))).toBe(false);
  });

  test("40-30: not a break point", () => {
    expect(isBreakPoint(makeGame(3, 2, "team1"))).toBe(false);
  });

  test("30-40: break point (receiver at 40)", () => {
    expect(isBreakPoint(makeGame(2, 3, "team1"))).toBe(true);
  });

  test("40-40 (deuce): no break point", () => {
    expect(isBreakPoint(makeGame(3, 3, "team1"))).toBe(false);
  });

  test("receiver advantage (raw 4-3): break point", () => {
    // team1 serving, team2 at 4 → receiver advantage = break point
    expect(isBreakPoint(makeGame(3, 4, "team1"))).toBe(true);
  });

  test("server advantage (raw 3-4 from server perspective): not a break point", () => {
    // team1 serving, team1 at 4, team2 at 3 → server has advantage
    expect(isBreakPoint(makeGame(4, 3, "team1"))).toBe(false);
  });
});

// ── checkGameWinner ──────────────────────────────────────────────────────────
describe("checkGameWinner", () => {
  test("3-0: no winner yet", () => {
    expect(checkGameWinner(3, 0)).toBeNull();
  });

  test("4-0: team1 wins", () => {
    expect(checkGameWinner(4, 0)).toBe("team1");
  });

  test("0-4: team2 wins", () => {
    expect(checkGameWinner(0, 4)).toBe("team2");
  });

  test("4-3: no winner (not 2-point lead)", () => {
    expect(checkGameWinner(4, 3)).toBeNull();
  });

  test("5-3: team1 wins", () => {
    expect(checkGameWinner(5, 3)).toBe("team1");
  });

  test("4-4: no winner", () => {
    expect(checkGameWinner(4, 4)).toBeNull();
  });

  test("5-4: no winner", () => {
    expect(checkGameWinner(5, 4)).toBeNull();
  });

  test("6-4: team1 wins", () => {
    expect(checkGameWinner(6, 4)).toBe("team1");
  });
});

// ── pointValue ───────────────────────────────────────────────────────────────
describe("pointValue", () => {
  test("no active power point → 1", () => {
    const game = makeGame(0, 0);
    expect(pointValue("team1", game)).toBe(1);
  });

  test("power point active for winner → 2", () => {
    const game = makeGame(0, 0);
    game.powerPoint = { usedBySide: "team1", activatedAtPoint: 1, consumed: false };
    expect(pointValue("team1", game)).toBe(2);
  });

  test("power point active for other side → 1", () => {
    const game = makeGame(0, 0);
    game.powerPoint = { usedBySide: "team2", activatedAtPoint: 1, consumed: false };
    expect(pointValue("team1", game)).toBe(1);
  });

  test("power point already consumed → 1", () => {
    const game = makeGame(0, 0);
    game.powerPoint = { usedBySide: "team1", activatedAtPoint: 1, consumed: true };
    expect(pointValue("team1", game)).toBe(1);
  });
});

// ── applyStatForPoint ────────────────────────────────────────────────────────
describe("applyStatForPoint", () => {
  function runStat(
    type: Parameters<typeof applyStatForPoint>[0]["type"],
    opts: Partial<Parameters<typeof applyStatForPoint>[0]> = {}
  ) {
    const stats = new Map();
    const base = {
      stats,
      serverId: "server",
      winnerId: "winner",
      loserId: "loser",
      type,
      wasBreakPoint: false,
      wasBreakPointConverted: false,
      isFirstServe: true,
      ...opts,
    };
    applyStatForPoint(base);
    return {
      winner: stats.get("winner"),
      loser: stats.get("loser"),
      server: stats.get("server"),
    };
  }

  test("ace: server.aces +1, firstServePointsWon +1", () => {
    const { server } = runStat("ace", { winnerId: "server" });
    expect(server.aces).toBe(1);
    expect(server.firstServePointsWon).toBe(1);
  });

  test("winner (server wins): server.winners +1, firstServePointsWon +1", () => {
    const { server } = runStat("winner", { winnerId: "server" });
    expect(server.winners).toBe(1);
    expect(server.firstServePointsWon).toBe(1);
  });

  test("return_winner: receiver.winners +1", () => {
    const { winner } = runStat("return_winner");
    expect(winner.winners).toBe(1);
  });

  test("good_return: receiver.winners +1", () => {
    const { winner } = runStat("good_return");
    expect(winner.winners).toBe(1);
  });

  test("double_fault: server.doubleFaults +1", () => {
    const { server } = runStat("double_fault");
    expect(server.doubleFaults).toBe(1);
  });

  test("unforced_error_server: server.unforcedErrors +1", () => {
    const { server } = runStat("unforced_error_server");
    expect(server.unforcedErrors).toBe(1);
  });

  test("unforced_error_receiver: loser.unforcedErrors +1, server.firstServePointsWon +1", () => {
    const { loser, server } = runStat("unforced_error_receiver", { winnerId: "server" });
    expect(loser.unforcedErrors).toBe(1);
    expect(server.firstServePointsWon).toBe(1);
  });

  test("break point converted: receiver.breakPointsWon +1", () => {
    const { winner } = runStat("return_winner", { wasBreakPoint: true, wasBreakPointConverted: true });
    expect(winner.breakPointsWon).toBe(1);
  });

  test("break point saved: server.breakPointsSaved +1", () => {
    const { server } = runStat("ace", { winnerId: "server", wasBreakPoint: true, wasBreakPointConverted: false });
    expect(server.breakPointsSaved).toBe(1);
  });

  test("stats initialised from zero for new player IDs", () => {
    const stats = new Map<string, ReturnType<typeof import("@/lib/tournament-engine")["emptyPlayerStat"]>>();
    applyStatForPoint({
      stats,
      serverId: "newServer",
      winnerId: "newWinner",
      loserId: "newLoser",
      type: "ace",
      wasBreakPoint: false,
      wasBreakPointConverted: false,
      isFirstServe: true,
    });
    expect(stats.has("newServer")).toBe(true);
    expect(stats.has("newWinner")).toBe(true);
    expect(stats.has("newLoser")).toBe(true);
  });
});

// ── generateRoundRobin ───────────────────────────────────────────────────────
describe("generateRoundRobin", () => {
  test("2 teams → 1 pairing", () => {
    const pairings = generateRoundRobin(["t1", "t2"]);
    expect(pairings).toHaveLength(1);
  });

  test("4 teams → 6 pairings (n*(n-1)/2)", () => {
    const pairings = generateRoundRobin(["t1", "t2", "t3", "t4"]);
    expect(pairings).toHaveLength(6);
  });

  test("no team plays itself", () => {
    const pairings = generateRoundRobin(["t1", "t2", "t3"]);
    for (const p of pairings) {
      expect(p.team1).not.toBe(p.team2);
    }
  });

  test("round numbers are sequential starting at 1", () => {
    const pairings = generateRoundRobin(["t1", "t2", "t3"]);
    const rounds = pairings.map((p) => p.round);
    expect(rounds).toEqual([1, 2, 3]);
  });
});

// ── validateMixedDoublesServingRule ──────────────────────────────────────────
describe("validateMixedDoublesServingRule", () => {
  test("non-mixed-doubles type → null", () => {
    expect(
      validateMixedDoublesServingRule({
        gameType: "mens_singles",
        isMatchPoint: true,
        serverGender: "male",
        targetReceiverGender: "female",
      })
    ).toBeNull();
  });

  test("mixed doubles, not match point → null", () => {
    expect(
      validateMixedDoublesServingRule({
        gameType: "mixed_doubles",
        isMatchPoint: false,
        serverGender: "male",
        targetReceiverGender: "female",
      })
    ).toBeNull();
  });

  test("mixed doubles match point: male server → female receiver → error string", () => {
    const result = validateMixedDoublesServingRule({
      gameType: "mixed_doubles",
      isMatchPoint: true,
      serverGender: "male",
      targetReceiverGender: "female",
    });
    expect(typeof result).toBe("string");
    expect(result!.length).toBeGreaterThan(0);
  });

  test("mixed doubles match point: same gender pair → null (allowed)", () => {
    expect(
      validateMixedDoublesServingRule({
        gameType: "mixed_doubles",
        isMatchPoint: true,
        serverGender: "male",
        targetReceiverGender: "male",
      })
    ).toBeNull();
  });
});
