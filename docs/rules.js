import { stats, items, enemies } from "./data.js";
const fresh = () => ({
  name: "Безымянный",
  face: 0,
  tint: 0,
  hp: 100,
  xp: 0,
  g: 48,
  inv: items.map((_, i) => (i == 0 ? 1 : i == 1 ? 2 : 0)),
  eq: { 0: 0 },
  up: {},
  skill: [0, 0],
  stage: 0,
  wins: 0,
  rating: 0,
  clan: "",
  side: 0,
  raid: 0,
});
function check(x) {
  if (!x) throw Error("Действие недоступно");
}
const safe = (s) =>
  typeof s == "string" && /^[а-яёa-z0-9 -]{2,16}$/i.test(s.trim());
function play(p, a, i, t, all, db) {
  let { max, atk, def, pts } = stats(p),
    b = p.b,
    msg = "",
    pay = (n) => {
      check(p.g >= n);
      p.g -= n;
    },
    heal = (n) => (p.hp = Math.min(max, p.hp + n)),
    end = () => {
      delete p.b;
      delete p.event;
    };
  if (a == "get") return "";
  if (a == "leave") {
    end();
    return "Вы вернулись в холл.";
  }
  if (a == "heal") {
    check(p.inv[1] && p.hp < max);
    p.inv[1]--;
    heal(35);
    return "Сыворотка подействовала.";
  }
  if (b) {
    check(a == "hit" && [0, 1, 2].includes(i));
    check(i != 1 || !b.block);
    b.block = i == 1;
    let heavy = b.turn % 3 == 2;
    check(i != 2 || b.focus >= 2);
    let d = Math.max(1, Math.round(atk * [1, 0.45, 2.4][i]) - (b.armor || 0));
    b.focus = i == 2 ? 0 : Math.min(2, b.focus + 1);
    if (b.f == 1 && !b.team && heavy && i != 1)
      b.hp = Math.min(b.max, b.hp + 8);
    if (b.f == 3 && i == 2) d = Math.round(d * 0.7);
    if (b.team) {
      let hp = db.prepare("select hp from raid").get().hp;
      d = Math.min(hp, d);
      p.g += Math.floor(((p.raid % 50) + d) / 50) * 4;
      p.raid += d;
      b.hp = hp - d;
      db.prepare("update raid set hp=?").run(b.hp || 1000);
    } else b.hp -= d;
    msg = "Ваш удар −" + d;
    if (b.hp <= 0) {
      let g = b.team
          ? 110
          : 22 + b.f * 9 + (b.bonus || 0) + (p.ending == 2 ? 7 : 0),
        x = (b.team ? 90 : 32 + b.f * 10) + (p.eq[10] ? 5 : 0);
      p.g += g;
      p.xp += x;
      p.wins++;
      end();
      if (p.wins == 10) {
        p.inv[12] = 1;
        msg += " · Получена маска";
      }
      if (p.wins == 20) {
        p.inv[17] = 1;
        msg += " · Получена моль";
      }
      if (b.duel) {
        p.rating += 10;
        p.lastDuel = b.target;
        p.lastTime = Date.now();
      } else if (!b.team) {
        if (b.f == p.stage) p.stage++;
        if (b.f == 2 && !p.inv[9]) {
          p.inv[9] = 1;
          msg += " · Получен ключ";
        }
        if (b.f == 3 && !p.inv[3]) {
          p.inv[3] = 1;
          msg += " · Получен Жнец минут";
        }
      }
      heal(15);
      return msg + " · Победа! +" + g + " жет. +" + x + " опыта";
    }
    let loss = Math.max(
      0,
      b.power * (heavy ? 3 : 1) - def - (i == 1 ? b.power * 3 : 0),
    );
    p.hp -= loss;
    b.turn++;
    if (p.hp <= 0) {
      p.hp = 1;
      end();
      return "Вас списали. Отдохните в палате.";
    }
    return msg + " · Ответ −" + loss;
  }
  let it = items[i];
  if (p.event) check(a == "fight");
  switch (a) {
    case "edit":
      check(safe(t) && i >= 0 && i < 72);
      p.name = t.trim();
      p.face = i % 2;
      p.tint = (i >> 1) % 6;
      p.build = Math.floor(i / 12);
      break;
    case "rest":
      p.hp = max;
      return "Вы проспали чужую смену.";
    case "buy":
      check(it?.[4] && (!p.inv[i] || i == 1));
      pay(it[4]);
      p.inv[i]++;
      break;
    case "equip":
      check(p.inv[i] && i != 1 && i != 9);
      if (p.eq[it[5]] == i) delete p.eq[it[5]];
      else p.eq[it[5]] = i;
      heal(0);
      break;
    case "up":
      check(p.inv[i] && [0, 2, 3].includes(it[5]) && (p.up[i] || 0) < 5);
      pay(20 + 15 * (p.up[i] || 0));
      p.up[i] = (p.up[i] || 0) + 1;
      break;
    case "skill":
      check(pts && [0, 1].includes(i));
      p.skill[i]++;
      break;
    case "side":
      check([1, 2].includes(i));
      p.side = i;
      break;
    case "clan":
      check(safe(t));
      p.clan = t.trim();
      break;
    case "ending":
      check(p.stage >= 4 && [1, 2].includes(i) && !p.ending);
      p.ending = i;
      p.xp += 120;
      break;
    case "go":
      check(finiteFloor(i) && i <= p.stage && p.hp > 1);
      p.event = { f: i, r: Math.floor(Math.random() * 3) };
      break;
    case "fight": {
      let { f, r } = p.event;
      check(i == 0 || i == 1);
      if (i) {
        if (r == 0) {
          pay(8);
          heal(30);
        }
        if (r == 1) {
          check(p.hp > 12);
          p.hp -= 12;
        }
        if (r == 2) {
          pay(10);
        }
      }
      delete p.event;
      let hp = [52, 92, 155, 205][f];
      p.b = {
        bonus: i && r == 1 ? 12 : 0,
        f,
        hp,
        max: hp,
        name: enemies[f],
        face: f == 3 ? p.face : 3 + f,
        power: [8, 13, 19, 24][f] - (i && r == 2 ? 4 : 0),
        turn: 0,
        focus: 0,
      };
      break;
    }
    case "duel": {
      let q = all.find((q) => q.id == i && q.id != p.id);
      check(
        q && p.hp > 1 && (p.lastDuel != i || Date.now() - p.lastTime > 60000),
      );
      let s = stats(q);
      p.b = {
        duel: true,
        target: i,
        f: 0,
        hp: s.max,
        max: s.max,
        face: q.face,
        name: q.name,
        power: s.atk,
        armor: s.def,
        turn: 0,
        focus: 0,
      };
      break;
    }
    case "team":
      check(p.hp > 1);
      p.b = {
        team: true,
        armor: 0,
        f: 2,
        hp: db.prepare("select hp from raid").get().hp,
        max: 1000,
        face: 5,
        name: "Коллективный разум",
        power:
          18 -
          (p.clan
            ? Math.min(
                5,
                all.filter((q) => q.clan == p.clan && q.id != p.id).length,
              )
            : 0),
        turn: 0,
        focus: 0,
      };
      break;
    default:
      check(false);
  }
  return msg;
}
const finiteFloor = (i) => i >= 0 && i <= 3;
export { fresh, check, play };
