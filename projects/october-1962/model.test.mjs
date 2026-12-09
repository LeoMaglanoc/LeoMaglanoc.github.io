import assert from "node:assert/strict";
import test from "node:test";
import { DEFAULTS, solve } from "../../assets/interactive/october-1962/model.mjs";

const best = (overrides = {}) => solve({ ...DEFAULTS, ...overrides }).bestOffers.map(({ id }) => id);
const branch = (id, overrides = {}) => solve({ ...DEFAULTS, ...overrides }).branches.find((offer) => offer.id === id);

test("the historical preset gives a unique equilibrium offer and responses to all offers", () => {
  const result = solve(DEFAULTS);
  assert.deepEqual(best(), ["private"]);
  assert.deepEqual(result.branches.map(({ response }) => response), ["reject", "accept", "accept", "wait"]);
  assert.deepEqual(branch("private").payoff, { washington: 4, moscow: 4 });
  assert.equal(result.privateThreshold, 0.5);
});

test("Moscow accepts exactly at the credibility threshold by the disclosed tie rule", () => {
  assert.equal(branch("private", { credibility: 0.49 }).response, "reject");
  assert.equal(branch("private", { credibility: 0.51 }).response, "accept");
  const tied = branch("private", { credibility: 0.5 });
  assert.equal(tied.response, "accept");
  assert.equal(tied.indifferent, true);
});

test("an unattractive public deal leaves Washington with optimal no-agreement paths", () => {
  assert.deepEqual(best({ credibility: 0.25 }), ["pledge", "private", "wait"]);
  assert.deepEqual(branch("wait").payoff, { washington: 0, moscow: 3 });
  assert.deepEqual(best({ credibility: 0.25, publicCost: 2 }), ["public"]);
});

test("a low standoff payoff makes the non-invasion pledge sufficient", () => {
  assert.deepEqual(best({ standoff: 0.5 }), ["pledge"]);
  assert.deepEqual(branch("pledge", { standoff: 0.5 }).payoff, { washington: 6, moscow: 1 });
});

test("ties retain every optimal Washington choice and thresholds can fall outside slider bounds", () => {
  assert.deepEqual(best({ publicCost: 0 }), ["public", "private"]);
  assert.equal(solve({ ...DEFAULTS, standoff: 0 }).privateThreshold, -0.25);
  assert.equal(solve({ ...DEFAULTS, standoff: 6 }).privateThreshold, 1.25);
  assert.deepEqual(best({ standoff: 6 }), ["pledge", "public", "private", "wait"]);
});

test("invalid assumptions are rejected", () => {
  for (const overrides of [{ credibility: -1 }, { credibility: 1.1 }, { publicCost: NaN }, { standoff: Infinity }]) {
    assert.throws(() => solve({ ...DEFAULTS, ...overrides }), RangeError);
  }
});
