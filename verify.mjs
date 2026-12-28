import assert from "node:assert/strict";
function player() {
  let cookie = "";
  return async (a = "get", i = 0, t = "", fail = false) => {
    let r = await fetch("http://127.0.0.1:3000/api", {
      method: "POST",
      headers: { cookie, "content-type": "application/json" },
      body: JSON.stringify({ a, i, t }),
    });
    cookie = r.headers.get("set-cookie")?.split(";")[0] || cookie;
    assert.equal(r.status, fail ? 400 : 200, a + " " + i);
    return (await r.json()).p;
  };
}
let x = player(),
  y = player();
let q = await y(),
  p = await x("edit", 71, "Кира");
assert.equal((await x()).name, "Кира");
await x("go", 3, "", true);
await x("buy", 5, "", true);
await x("side", 1);
await x("up", 0);
for (let f = 0; f < 4; f++) {
  await x("rest");
  await x("go", f);
  p = await x("fight");
  for (let j = 0; p.b && j < 50; j++) {
    let b = p.b;
    if (p.hp < 45 && p.inv[1]) await x("heal");
    p = await x("hit", b.turn % 3 == 2 ? 1 : b.focus == 2 ? 2 : 0);
  }
  console.log(f, p.stage, p.hp, p.g);
  assert.equal(p.stage, f + 1);
  if (f == 1) {
    await x("buy", 2);
    await x("equip", 2);
    await x("skill", 0);
  }
  if (f == 2) {
    await x("buy", 4);
    await x("equip", 4);
  }
}
assert.equal(p.inv[3], 1);
await x("ending", 1);
await x("equip", 3);
await x("rest");
await x("duel", q.id);
await x("hit", 1);
await x("hit", 1, "", true);
await x("leave");
for (let c of [x, y]) await c("clan", 0, "Город" + p.id);
p = await x("team");
assert.equal(p.b.power, 17);
p = await x("hit");
q = await y("team");
assert.equal(p.b.hp, q.b.hp);
console.log("OK");
