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
assert.equal(p.inv.length, 35);
assert.equal(p.eq[13], 34);
assert.equal(p.inv[25], 1);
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

const hero = fresh();
const step = (action, i = 0, t) => play(hero, action, i, t, []);
step("get");
assert.throws(() => step("ward", 1));
assert.throws(() => step("guardian", 1));
assert.throws(() => step("place", 13, [101, 50]));
step("place", 13, [64, 70]);
assert.deepEqual(hero.positions[13], [64, 70]);
step("tidy");
assert.deepEqual(hero.positions, {});
step("buy", 26);
assert.equal(hero.eq[14], 26);
hero.stage = 3;
hero.xp = 300;
hero.eq[0] = 2;
hero.inv[2] = 1;
for (let id = 0; id < 3; id++) {
  step("rest");
  step("guardian", id);
  let phase = false;
  const baseline = hero.b.max;
  for (let j = 0; hero.b && j < 30; j++) {
    const b = hero.b;
    phase ||= !!b.enraged;
    step(
      "hit",
      heavyTurn(b)
        ? id === 1 && b.focus === 2
          ? 2
          : 1
        : b.focus === 2
          ? 2
          : 0,
    );
  }
  assert.ok(phase);
  assert.equal(hero.kills[id], 1);
  assert.equal(hero.eq[16 + id], 31 + id);
  assert.equal(hero.stage, 3);
  step("ward", id + 1);
  step("guardian", id);
  assert.ok(hero.b.max > baseline);
  step("leave");
}
console.log("Ward, guardians and replay OK");

for (let r = 0; r < 3; r++) {
  const visitor = fresh();
  visitor.hp = 60;
  play(visitor, "go", 0, "", []);
  visitor.event.r = r;
  play(visitor, "useProp", 0, "", []);
  assert.ok(visitor.event.used && !visitor.b);
  assert.throws(() => play(visitor, "useProp", 0, "", []));
  play(visitor, "flip", 0, "", []);
  play(visitor, "fight", 0, "", []);
  assert.equal(visitor.b.power, r === 2 ? 4 : 8);
  assert.equal(visitor.b.bonus, r === 1 ? 12 : 0);
  assert.equal(visitor.hp, [90, 48, 60][r]);
}
console.log("Landing interactions OK");
