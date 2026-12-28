import {
  stats,
  items,
  enemies,
  quests,
  heavyTurn,
  roles,
  guardians,
  guardianPower,
  guardianStats,
  guardianOpen,
  wards,
  furnishingSlots,
} from "./data.js?v=8ca88073aadd";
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
  skill: [0, 0, 0, 0],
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
export function flip(mask, i) {
  for (let n = 0; n < 9; n++)
    if (
      Math.abs((n % 3) - (i % 3)) +
        Math.abs(Math.floor(n / 3) - Math.floor(i / 3)) <=
      1
    )
      mask ^= 1 << n;
  return mask;
}
function puzzle() {
  let mask = 511;
  const pool = Array.from({ length: 9 }, (_, i) => i);
  for (let j = 0; j < 4; j++)
    mask = flip(
      mask,
      pool.splice(Math.floor(Math.random() * pool.length), 1)[0],
    );
  return { mask, left: 7, initial: mask };
}
function play(p, a, i, t, all, db) {
  check(Number.isInteger(i));
  while (p.inv.length < items.length) p.inv.push(0);
  while (p.skill.length < 4) p.skill.push(0);
  p.claimed ??= [];
  delete p.build;
  p.role ??= 0;
  p.moves ??= 0;
  p.night ??= 0;
  p.repairs ??= 0;
  p.kills ??= [0, 0, 0];
  p.ward ??= 0;
  p.positions ??= {};
  if (!p.welcome) {
    p.inv[25] = 1;
    p.eq[13] = 25;
    p.welcome = true;
  }
  // Keep the original bookcase available when upgrading an existing ward.
  if (!p.inv[34]) {
    p.inv[34] = 1;
    if (p.eq[13] === 25) p.eq[13] = 34;
  }
  const coat = p.eq[12];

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
    check(a == "hit" && [0, 1, 2, 3].includes(i));
    check(i != 1 || !b.block);
    b.block = i == 1;
    let heavy = heavyTurn(b);
    const power = guardianPower(b);
    const cut = b.guardian === 2 && b.enraged && i === 2;
    if (i === 3) {
      check(!b.used && (p.role !== 2 || p.hp > 10));
      b.used = true;
      p.moves++;
      if (p.role === 0) heal(24);
      if (p.role === 2) p.hp -= 10;
    }
    if (i === 1 && coat === 19) heal(5);
    if (i === 2 && coat === 22) heal(14);
    check(i != 2 || b.focus >= 2);
    let d = Math.max(
      1,
      Math.round(atk * [1, 0.45, 2.4, 1 + p.role][i]) - (b.armor || 0),
    );
    if (i === 3) d += p.skill[3] * 6 + (coat === 24 ? 18 : 0);
    b.focus = i == 2 ? 0 : Math.min(2, b.focus + 1);
    if (b.guardian === 1 && heavy && i !== 2)
      b.hp = Math.min(b.max, b.hp + (b.enraged ? 24 : 12));
    if (b.guardian === 2 && b.enraged && i === 0) d = Math.ceil(d / 2);
    if (b.guardian == null && b.f == 1 && !b.team && heavy && i != 1)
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
    msg = (i === 3 ? roles[p.role][1] : "Ваш удар") + " −" + d;
    if (b.hp <= 0) {
      let g = b.team
          ? 110
          : 22 + b.f * 9 + (b.bonus || 0) + (p.ending == 2 ? 7 : 0),
        x = (b.team ? 90 : 32 + b.f * 10) + (p.eq[10] ? 5 : 0);
      if (p.eq[13] != null) x += items[p.eq[13]][3];
      if (b.guardian != null) {
        const id = b.guardian;
        g += 34 + 12 * p.kills[id];
        x += 32 + 10 * p.kills[id];
        if (!p.kills[id]) {
          p.inv[31 + id] = 1;
          p.eq[16 + id] = 31 + id;
          msg += " · Открыта палата «" + wards[id + 1] + "»";
        }
        p.kills[id]++;
      }
      if (b.solved) p.repairs++;
      if (coat === 20) g += 9;
      if (b.night) {
        p.night++;
        g += 15 + p.night * 2;
        x += 22;
      }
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
      } else if (!b.team && !b.night && b.guardian == null) {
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
      if (Math.floor((p.xp - x) / 60) < Math.floor(p.xp / 60))
        msg += " · Новый уровень!";
      return msg + " · Победа! +" + g + " жет. +" + x + " опыта";
    }
    let loss = Math.max(
      0,
      power * (heavy ? 3 : 1) - def - (i == 1 ? power * 3 : 0),
    );
    if (cut || (i === 3 && p.role === 1)) loss = 0;
    if (b.guardian != null && !b.enraged && b.hp <= b.max / 2) {
      b.enraged = true;
      if (b.guardian === 0) b.phaseStart = b.turn + 1;
      msg += " · Вторая фаза";
    }
    if (heavy && coat === 23) loss = Math.max(0, loss - 12);
    if (loss && b.curse === 0) b.hp = Math.min(b.max, b.hp + 6);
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
  if (p.event) check(["fight", "flip", "resetGrid", "useProp"].includes(a));
  switch (a) {
    case "shuffle": {
      const deck = [3, 4, 8, 12, 15, 23, 3, 4, 8, 12, 15, 23];
      for (let j = deck.length - 1; j > 0; j--) {
        const k = Math.floor(Math.random() * (j + 1));
        [deck[j], deck[k]] = [deck[k], deck[j]];
      }
      p.memory = { deck, open: [], found: [], tries: 12 };
      break;
    }
    case "card": {
      const m = p.memory;
      check(m?.tries > 0 && i >= 0 && i < 12 && !m.found.includes(i));
      if (m.open.length === 2) m.open = [];
      check(!m.open.includes(i));
      m.open.push(i);
      if (m.open.length === 2) {
        m.tries--;
        if (m.deck[m.open[0]] === m.deck[i]) {
          m.found.push(...m.open);
          m.open = [];
          if (m.found.length === 12 && p.paidAt !== p.wins) {
            p.paidAt = p.wins;
            p.g += 20;
            p.xp += 20;
            return "Память восстановлена · +20 жет. +20 опыта";
          }
        }
      }
      break;
    }
    case "claim": {
      check(quests[i] && quests[i][1](p) && !p.claimed.includes(i));
      p.claimed.push(i);
      p.g += quests[i][2];
      p.xp += 25;
      return "+" + quests[i][2] + " жет. · +25 опыта";
    }
    case "flip": {
      const e = p.event;
      check(e?.left > 0 && !e.solved && i >= 0 && i < 9);
      e.mask = flip(e.mask, i);
      e.left--;
      if (e.mask === 511) {
        e.solved = true;
        return "Питание восстановлено!";
      }
      break;
    }
    case "resetGrid": {
      const e = p.event;
      check(e?.initial != null && !e.solved);
      e.left = 7;
      e.mask = e.initial;
      break;
    }
    case "edit":
      check(safe(t) && i >= 0 && i < 216);
      p.name = t.trim();
      p.face = i % 2;
      p.tint = (i >> 1) % 6;

      p.role = Math.floor(i / 72);
      p.created = true;
      break;
    case "guardian": {
      check(guardians[i] && guardianOpen(p, i) && p.hp > 1);
      const { hp, power } = guardianStats(p, i);
      p.b = {
        guardian: i,
        rank: p.kills[i],
        f: i,
        name: guardians[i][0],
        face: 6 + i,
        max: hp,
        hp,
        power,
        turn: 0,
        focus: coat === 21 ? 1 : 0,
      };
      break;
    }
    case "ward":
      check(wards[i] && (i === 0 || p.kills[i - 1] > 0));
      p.ward = i;
      break;
    case "place":
      check(
        furnishingSlots.includes(i) &&
          p.eq[i] != null &&
          Array.isArray(t) &&
          t.length === 2 &&
          t.every(Number.isInteger) &&
          t[0] >= 5 &&
          t[0] <= 95 &&
          t[1] >= 25 &&
          t[1] <= 92,
      );
      p.positions[i] = t;
      break;
    case "tidy":
      p.positions = {};
      break;
    case "rest":
      p.hp = max;
      return "Вы проспали чужую смену.";
    case "buy":
      check(it?.[4] && (!p.inv[i] || i == 1));
      pay(it[4]);
      p.inv[i]++;
      if (it[5] === 12 || furnishingSlots.includes(it[5])) {
        p.eq[it[5]] = i;
        heal(0);
      }
      break;
    case "equip":
      check(p.inv[i] && i != 1 && i != 9);
      if (p.eq[it[5]] == i) delete p.eq[it[5]];
      else p.eq[it[5]] = i;
      heal(0);
      break;
    case "up":
      check(p.inv[i] && [0, 2, 3, 12].includes(it[5]) && (p.up[i] || 0) < 5);
      pay(20 + 15 * (p.up[i] || 0));
      p.up[i] = (p.up[i] || 0) + 1;
      break;
    case "skill":
      check(pts > 0 && [0, 1, 2, 3].includes(i));
      p.skill[i]++;
      if (i === 2) p.hp += 12;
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
    case "night":
      check(p.stage >= 1 && p.hp > 1);
      p.event = {
        ...puzzle(),
        f: p.night % Math.min(p.stage, 3),
        r: Math.floor(Math.random() * 3),
        night: true,
        curse: p.night % 3,
      };
      break;
    case "go":
      check(finiteFloor(i) && i <= p.stage && p.hp > 1);
      p.event = { ...puzzle(), f: i, r: Math.floor(Math.random() * 3) };
      break;
    case "useProp":
    case "fight": {
      const e = p.event;
      check(e && (i === 0 || i === 1));
      let { f, r, solved, night, curse } = e;
      if (a === "useProp" || i === 1) {
        check(!e.used);
        if (r === 0) {
          pay(8);
          heal(30);
        }
        if (r === 1) {
          check(p.hp > 12);
          p.hp -= 12;
        }
        if (r === 2) pay(10);
        e.used = true;
        if (a === "useProp")
          return [
            "Тишина куплена. В голове снова слышно часы.",
            "Кровь принята. Премия после победы.",
            "Ворон вычеркнул вас из донесения.",
          ][r];
      }
      delete p.event;
      let hp = night ? 95 + 30 * p.night : [52, 92, 155, 205][f];
      p.b = {
        bonus: (e.used && r == 1 ? 12 : 0) + (solved ? 15 : 0),
        solved,
        night,
        curse,
        armor: curse === 2 ? 6 : 0,
        f,
        hp,
        max: hp,
        name: enemies[f],
        face: f == 3 ? p.face : 3 + f,
        power:
          (night ? 12 + 3 * p.night : [8, 13, 19, 24][f]) -
          (e.used && r == 2 ? 4 : 0),
        turn: 0,
        focus: solved ? 2 : coat === 21 ? 1 : 0,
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
        focus: coat === 21 ? 1 : 0,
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
        focus: coat === 21 ? 1 : 0,
      };
      break;
    default:
      check(false);
  }
  return msg;
}
const finiteFloor = (i) => i >= 0 && i <= 3;
export { fresh, check, play };
