import assert from "node:assert/strict";
import { fresh, play, flip } from "./docs/rules.js";
import { stats, heavyTurn } from "./docs/data.js";
const p = {
  ...fresh(),
  name: "Вера",
  inv: fresh().inv.slice(0, 19),
  skill: [1, 0],
  xp: 60,
};
const act = (a, i = 0, t) => play(p, a, i, t, []);
act("get");
assert.equal(p.inv.length, 25);
assert.deepEqual(p.skill, [1, 0, 0, 0]);
assert.equal(stats(p).pts, 0);
act("edit", 143, "Алекс");
assert.equal(p.role, 1);
act("buy", 19);
assert.equal(p.eq[12], 19);
act("claim", 0);
assert.throws(() => act("claim", 0));
act("shuffle");
const pairs = () => {
  for (const n of new Set(p.memory.deck)) {
    act("card", p.memory.deck.indexOf(n));
    act("card", p.memory.deck.lastIndexOf(n));
  }
};
let start = p.g;
pairs();
assert.equal(p.g, start + 20);
act("shuffle");
pairs();
assert.equal(p.g, start + 20);
assert.throws(() => act("night"));
act("go");
for (let m = 0; m < 512; m++) {
  let mask = p.event.mask,
    steps = [];
  for (let i = 0; i < 9; i++)
    if (m & (1 << i)) {
      mask = flip(mask, i);
      steps.push(i);
    }
  if (mask === 511) {
    for (let i of steps) act("flip", i);
    break;
  }
}
assert.ok(p.event.solved);
act("fight");
assert.equal(p.b.focus, 2);
act("hit", 3);
assert.throws(() => act("hit", 3));
act("hit", 2);
assert.equal(p.stage, 1);
act("claim", 1);
act("skill", 2);
assert.equal(stats(p).max, 128);
for (let n = 0; n < 3; n++) {
  act("rest");
  act("night");
  act("fight");
  assert.equal(p.b.curse, n);
  for (let i = 0; p.b && i < 30; i++)
    act("hit", heavyTurn(p.b) ? 1 : p.b.focus === 2 ? 2 : 0);
  assert.equal(p.night, n + 1);
  assert.equal(p.stage, 1);
}
console.log("Progression OK");
