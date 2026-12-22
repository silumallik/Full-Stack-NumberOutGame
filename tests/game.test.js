import test from "node:test";
import assert from "node:assert/strict";
import { calculatePayout } from "../services/game.js";

test("first-position hit returns 4x and a net win", () => {
  assert.deepEqual(calculatePayout(100, [3, 6, 9], 3), {
    matchedPosition: 1, payoutMultiplier: 4, payoutAmount: 400, netProfit: 300, resultStatus: "WIN",
  });
});

test("second-position hit returns 2x and a net win", () => {
  assert.deepEqual(calculatePayout(100, [2, 5, 8], 5), {
    matchedPosition: 2, payoutMultiplier: 2, payoutAmount: 200, netProfit: 100, resultStatus: "WIN",
  });
});

test("third-position hit returns the bet and breaks even", () => {
  assert.deepEqual(calculatePayout(100, [1, 4, 7], 7), {
    matchedPosition: 3, payoutMultiplier: 1, payoutAmount: 100, netProfit: 0, resultStatus: "BREAK_EVEN",
  });
});

test("no hit loses the original virtual bet", () => {
  assert.deepEqual(calculatePayout(100, [2, 4, 8], 5), {
    matchedPosition: null, payoutMultiplier: 0, payoutAmount: 0, netProfit: -100, resultStatus: "LOSS",
  });
});

test("invalid bets, picks, and draws are rejected", () => {
  assert.throws(() => calculatePayout(0, [1, 2, 3], 1), /Invalid player selection/);
  assert.throws(() => calculatePayout(10, [1, 1, 3], 1), /Invalid player selection/);
  assert.throws(() => calculatePayout(10, [1, 2, 3], 10), /Invalid player selection/);
});
