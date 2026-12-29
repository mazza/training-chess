import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { Chess } from "chess.js";
import { LEVELS, levelById } from "./levels.ts";
import { chooseMove } from "./search.ts";

function legal(fen: string, move: { from: string; to: string; promotion?: string }) {
  const chess = new Chess(fen);
  const played = chess.move(move);
  assert.ok(played);
  return played;
}

describe("rules", () => {
  it("accepts the king's pawn and rejects an illegal leap", () => {
    const chess = new Chess();
    assert.equal(chess.move("e4")?.san, "e4");
    assert.throws(() => new Chess().move("e5"));
  });
});

describe("levels", () => {
  it("lists eight opponents, from a capture-only beginner to uncapped Stockfish", () => {
    assert.equal(LEVELS.length, 8);
    assert.equal(LEVELS.map((level) => level.id).join(","), "1,2,3,4,5,6,7,8");
    assert.equal(levelById(1).kind, "hungry");
    assert.equal(levelById(6).kind, "search");
    assert.equal(levelById(6).depth, 4);
    assert.equal(levelById(7).kind, "stockfish");
    assert.equal(levelById(7).limitStrength, true);
    assert.equal(levelById(7).elo, 1750);
    assert.equal(levelById(8).limitStrength, false);
    assert.equal(levelById(99).id, 1);
  });
});

describe("search", () => {
  it("level 1 takes the only capture and leaves the caller's position alone", () => {
    const fen = "4k3/8/8/8/8/8/4p3/4K3 w - - 0 1";
    const chess = new Chess(fen);
    const move = chooseMove(chess, 1, () => 0);
    assert.equal(chess.fen(), fen);
    const played = legal(fen, move);
    assert.equal(played.captured, "p");
    assert.equal(played.to, "e2");
  });

  it("a short search returns a legal move and does not keep the position", () => {
    const fen = new Chess().fen();
    const chess = new Chess();
    const move = chooseMove(chess, 4, () => 0);
    assert.equal(chess.fen(), fen);
    legal(fen, move);
  });

  it("refuses to search a Stockfish level inside the teaching engine", () => {
    assert.throws(() => chooseMove(new Chess(), 8, () => 0));
  });
});
