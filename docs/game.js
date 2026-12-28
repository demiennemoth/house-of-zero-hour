import { fresh, play } from "./rules.js?v=a950ec0f46dc";
const solo = !document.body.hasAttribute("data-online");
const baseKey = "house-of-zero-hour.v1";
let slot = Number(localStorage.getItem(baseKey + ".active")) || 0;
const saveKey = (i) => baseKey + (i ? "." + i : "");
let preview = 0,
  moving = 13,
  result,
  wardrobe = true,
  grid = false,
  first = true;
function localAction(a, i, t) {
  const key = saveKey(slot);
  const player = JSON.parse(localStorage.getItem(key)) || {
    ...fresh(),
    id: slot + 1,
  };
  if (["duel", "clan", "team"].includes(a)) return { ok: false };
  let msg;
  try {
    msg = play(player, a, i, t, []);
  } catch {
    return { ok: false };
  }
  localStorage.setItem(key, JSON.stringify(player));
  return { ok: true, json: () => ({ p: player, msg, people: [] }) };
}
import {
  stats,
  items,
  floors,
  enemies,
  quests,
  roles,
  curses,
  heavyTurn,
  guardians,
  guardianPower,
  guardianStats,
  guardianOpen,
  wards,
  furnishingSlots,
} from "./data.js?v=8ca88073aadd";
const $ = (s) => document.querySelector(s),
  main = $("main"),
  music = $("audio");
let p,
  s,
  view = "",
  sel = 0,
  msg = "",
  people = [],
  boss,
  busy = false,
  timer,
  ctx,
  muted = localStorage.quiet == "1";
music.volume = 0.32;
function sound(a) {
  if (muted) return;
  music.play().catch(() => {});
  ctx ??= new AudioContext();
  let o = ctx.createOscillator(),
    g = ctx.createGain(),
    t = ctx.currentTime;
  o.type = a == "hit" ? "sawtooth" : "triangle";
  o.frequency.value = { hit: 140, buy: 1250, equip: 820, go: 240 }[a] || 490;
  o.frequency.exponentialRampToValueAtTime(70, t + 0.15);
  g.gain.value = 0.08;
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.18);
  o.connect(g).connect(ctx.destination);
  o.start();
  o.stop(t + 0.2);
}
function note(m) {
  clearTimeout(timer);
  $("output").textContent = m;
  timer = setTimeout(() => ($("output").textContent = ""), 2900);
}
async function action(a, i = 0, t) {
  if (busy) return;
  busy = true;
  try {
    let r = solo
      ? localAction(a, i, t)
      : await fetch("/api", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ a, i, t }),
        });
    if (!r.ok)
      return note("Проверьте запас жетонов, здоровье и введённое имя.");
    let data = await r.json();
    const previous = p?.b;
    p = data.p;
    s = stats(p);
    if (first) {
      first = false;
      if (
        !p.created &&
        !p.xp &&
        !p.b &&
        !p.event &&
        p.name === "Безымянный" &&
        p.g === 48
      )
        view = "edit";
    }
    if (["go", "night", "fight", "leave"].includes(a)) grid = false;
    if (["go", "night", "fight", "leave", "useProp"].includes(a))
      inspecting = false;
    if (a === "go" || a === "night") {
      const dest = p.event.f;
      const bg = new Image();
      bg.src = "r" + ((dest + 1) % 4) + ".webp";
      main.classList.add("travel");
      if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
        await new Promise((resolve) => setTimeout(resolve, 620));
    }
    if (a === "night" || a === "guardian" || a === "leave") view = "";
    if (a === "buy" && i >= 19 && i < 25) {
      view = "bag";
      wardrobe = true;
    }
    if (p.event?.solved) grid = false;

    boss = data.boss;
    if (["get", "clan", "duel"].includes(a)) people = data.people;
    if (["go", "fight", "leave", "team", "duel", "hit", "edit"].includes(a))
      view = "";
    if (a === "claim") note("Награда получена");
    if (a == "rest") view = "room";
    if (a == "buy")
      note(
        furnishingSlots.includes(items[i][5])
          ? "Покупка установлена в палате"
          : i >= 19
            ? "Костюм куплен и надет"
            : "Покупка в личных вещах",
      );
    if (a == "edit")
      note(
        p.name +
          " · " +
          roles[p.role][0] +
          " · Откройте лавку или выберите этаж",
      );
    if (a === "ward") view = "room";
    if (previous?.guardian != null && a === "hit" && !p.b) {
      result = {
        id: previous.guardian,
        won: p.kills[previous.guardian] > previous.rank,
        msg: data.msg,
      };
      view = "prize";
      note("");
    } else if (data.msg) note(data.msg);
    if (a === "leave" && previous == null) {
      view = "map";
      note("");
    }
    render();
    if (a === "go" || a === "night") main.classList.add("arrival");
    if (a == "hit" && p.b) {
      $(".actor").classList.add("attack");
      $(".enemy").classList.add("pain");
    }
  } catch (e) {
    console.error(e);
    note("Нет связи с Домом. Обновите страницу.");
  } finally {
    busy = false;
  }
}
const imageIds = [
    8,
    9,
    10,
    11,
    12,
    13,
    14,
    15,
    7,
    3,
    16,
    17,
    18,
    19,
    20,
    21,
    22,
    23,
    24,
    25,
    26,
    27,
    28,
    29,
    30,
    31,
    32,
    33,
    34,
    35,
    36,
    37,
    38,
    39,
    "medicine",
  ],
  pic = (i, c = "") => '<img class="' + c + '" src="' + i + '.webp" alt="">',
  art = (i) => pic(imageIds[i]),
  btn = (label, a, i = 0, c = "", off = false) =>
    '<button class="' +
    c +
    '" data-a="' +
    a +
    '" data-i="' +
    i +
    '" ' +
    (off ? "disabled" : "") +
    ">" +
    label +
    "</button>",
  bar = (v, m, color, label = "") =>
    '<span class="bar" style="--pct:' +
    Math.max(0, (100 * v) / m) +
    "%;--color:" +
    color +
    '">' +
    label +
    v +
    " / " +
    m +
    "</span>",
  tag = (label, a, x, y, mx, my) =>
    '<button class="tag" style="left:' +
    x +
    "%;top:" +
    y +
    "%;--x:" +
    mx +
    "%;--y:" +
    my +
    '%" data-a="' +
    a +
    '">' +
    label +
    "<i></i></button>",
  popup = (title, body, side = false, close = true) =>
    '<div class="veil"><section class="' +
    (side ? "side" : "") +
    '">' +
    (close ? btn("×", "@", 0, "close") : "") +
    "<h2>" +
    title +
    "</h2>" +
    body +
    "</section></div>",
  coin = '<span class="coin"></span>',
  nav = [
    ["Досье", "edit", 7],
    ["Вещи", "bag", 0],
    ["Этажи", "map", 1],
    ["Журнал", "log", 2],
    ["Палата", "room", 3],
    ["Лавка", "shop", 6],
    [solo ? "Фракции" : "Арена", "social", 5],
  ];
function actor(face, c = "", a = "@edit") {
  let e = { ...p.eq },
    hero = !c;
  if (hero && view === "shop" && wardrobe && sel >= 19) e[12] = sel;
  const suit = hero && e[12];
  return (
    '<button aria-label="' +
    (hero ? "Герой" : "Собеседник") +
    '" class="actor ' +
    c +
    '" data-a="' +
    a +
    '"><span class="body"><img class="base" src="p' +
    face +
    '.webp" style="filter:hue-rotate(' +
    (hero ? p.tint * 57 : 0) +
    "deg)" +
    (suit ? ";clip-path:inset(0 0 82% 0)" : "") +
    '">' +
    (suit ? pic(imageIds[suit], "suit") : "") +
    (hero
      ? '<span class="blink"></span>' +
        (e[7] ? pic(imageIds[e[7]], "mask face" + face) : "") +
        (e[2] ? pic(e[2] + 8, "hat") : "") +
        (e[3] ? pic(14, "scarf") : "") +
        (view !== "edit" && e[0] != null ? pic(e[0] + 8, "weapon") : "") +
        (e[4] ? pic(imageIds[e[4]], "pet") : "")
      : "") +
    "</span></button>"
  );
}
function stock(shop) {
  let ids = items
    .map((_, i) => i)
    .filter((i) => (shop ? items[i][4] : p.inv[i]));
  if (shop)
    ids = ids.filter((i) => (wardrobe ? i >= 19 && i < 25 : i < 19 || i >= 25));
  if (!ids.includes(sel)) sel = ids[0];
  let [name, lore, r, v, price, k] = items[sel],
    n = p.up[sel] || 0,
    worn = p.eq[k] == sel;
  return popup(
    shop ? "Лавка Гроббса" : "Личные вещи",
    (shop
      ? '<div class="tabs">' +
        btn("Гардероб", "category", 1, wardrobe ? "selected" : "") +
        btn("Снаряжение и палата", "category", 0, !wardrobe ? "selected" : "") +
        "</div>"
      : "") +
      ids
        .map((i) =>
          btn(
            art(i) +
              "<b>" +
              (i == 1 ? p.inv[i] : p.eq[items[i][5]] == i ? "◆" : "") +
              "</b>",
            "select",
            i,
            "slot " +
              (shop && wardrobe ? "garment " : "") +
              (i == sel ? "selected" : ""),
          ),
        )
        .join("") +
      "<p><b>" +
      name +
      (n ? " +" + n : "") +
      "</b> · " +
      ["Обычное", "Редкое", "Легендарное", "Аномальное"][r] +
      "</p>" +
      lore +
      "<p>" +
      [
        "Урон",
        "Лечение",
        "Защита",
        "Защита",
        "Урон спутника",
        "Здоровье в палате и вне её",
        "Тайный проход",
        "Защита",
        "Здоровье",
        "Здоровье",
        "Опыт за победу",
        "Урон",
        "Защита",
        "Опыт за победу",
        "Здоровье",
        "Урон",
        "Здоровье",
        "Урон",
        "Защита",
      ][k] +
      " +" +
      (v + n) +
      "</p>" +
      (shop
        ? btn(
            p.inv[sel] && sel != 1 ? "Куплено" : "Купить · " + coin + price,
            "buy",
            sel,
            "primary",
            p.g < price || (p.inv[sel] && sel != 1),
          )
        : sel == 1
          ? btn("Применить", "heal")
          : sel == 9
            ? btn("К нулевому этажу", "@map")
            : btn(
                furnishingSlots.includes(k)
                  ? worn
                    ? "Убрать"
                    : "Установить"
                  : worn
                    ? "Снять"
                    : "Надеть",
                "equip",
                sel,
                "primary",
              ) +
              ([0, 2, 3, 12].includes(k) && n < 5
                ? btn(
                    "Улучшить · " + coin + (20 + n * 15),
                    "up",
                    sel,
                    "",
                    p.g < 20 + n * 15,
                  )
                : "")) +
      "<p>" +
      coin +
      p.g +
      " · Урон " +
      s.atk +
      " · Защита " +
      s.def +
      "</p>" +
      btn(shop ? "Мои вещи" : "В лавку", shop ? "@bag" : "@shop") +
      (shop && wardrobe
        ? "<p><small>Примерка · покупка сразу сменит костюм</small></p>"
        : ""),
    true,
  );
}
const roomFile = (i) => (i ? "ward" + i : "infirmary");
const layout = {
  5: [48, 43, 19],
  8: [35, 80, 40],
  9: [46, 86, 24],
  10: [91, 77, 51],
  11: [68, 84, 17],
  13: [81, 74, 47],
  14: [60, 79, 24],
  15: [15, 80, 35],
  16: [28, 34, 14],
  17: [50, 34, 14],
  18: [72, 34, 14],
};
function furniture() {
  return furnishingSlots
    .filter((k) => p.eq[k] != null)
    .map((k) => {
      const [x, y] = p.positions[k] || layout[k],
        h = p.eq[k] === 34 ? 54 : p.eq[k] === 29 ? 29 : layout[k][2];
      return (
        '<button aria-label="' +
        items[p.eq[k]][0] +
        '" data-a="piece" data-i="' +
        k +
        '" class="piece ' +
        (p.eq[k] === 34 ? "medicine " : "") +
        (k >= 16 ? "trophy " : "") +
        (view === "arrange" && moving === k ? "picked" : "") +
        '" style="left:' +
        x +
        "%;bottom:" +
        (100 - y) +
        "%;height:" +
        h +
        "%;z-index:" +
        Math.floor(y) +
        '">' +
        art(p.eq[k]) +
        "</button>"
      );
    })
    .join("");
}
function panel() {
  switch (view) {
    case "bag":
    case "shop":
      return stock(view == "shop");
    case "memory": {
      const m = p.memory;
      return (
        '<div class="tabletop"><h2>Бюро воспоминаний</h2>' +
        "<small>Найдите шесть пар за 12 попыток. Откройте две карточки, затем выберите следующую.</small>" +
        (m
          ? '<div class="deck">' +
            m.deck
              .map((id, i) => {
                const found = m.found.includes(i),
                  shown = m.open.includes(i);
                return btn(
                  found || shown
                    ? pic(id)
                    : '<img src="moth.svg" alt="Рубашка">',
                  "card",
                  i,
                  found ? "matched" : "",
                  found || !m.tries || (shown && m.open.length === 1),
                );
              })
              .join("") +
            "</div><p>" +
            (m.found.length === 12
              ? "Все пары собраны"
              : m.tries
                ? "Осталось попыток · " + m.tries
                : "Попытки кончились") +
            "</p>"
          : "") +
        "<p>" +
        (p.paidAt === p.wins
          ? "Новая награда откроется после победы в бою."
          : "Награда · 20 жетонов и 20 опыта") +
        "</p>" +
        btn(m ? "Перемешать" : "Разложить карты", "shuffle", 0, "primary") +
        btn("В палату", "@room") +
        "</div>"
      );
    }
    case "slots":
      return popup(
        "Книга жильцов",
        "<p>У каждого героя свои вещи, этажи и сохранение.</p>" +
          [0, 1, 2]
            .map((n) => {
              const q = JSON.parse(localStorage.getItem(saveKey(n)));
              return btn(
                pic("p" + (q?.face || 0)) +
                  " № " +
                  (n + 1) +
                  "　" +
                  (q?.created || q?.xp || (q?.name && q.name !== "Безымянный")
                    ? q.name + " · ур. " + stats(q).l
                    : "Создать героя"),
                "switch",
                n,
                "row " + (slot === n ? "selected" : ""),
              );
            })
            .join(""),
      );
    case "edit":
      return popup(
        !p.created && p.name === "Безымянный"
          ? "Создание героя"
          : "Личное дело № " + p.id,
        '<div class="identity"><input id="name" aria-label="Имя героя" placeholder="Имя героя" maxlength="16" autocomplete="off" value="' +
          (p.name === "Безымянный" ? "" : p.name) +
          '">' +
          btn("Случайно", "random") +
          "</div>" +
          '<div class="looks">' +
          [0, 1]
            .map((i) =>
              btn(
                '<span class="headshot" style="background-image:url(p' +
                  i +
                  '.webp)"></span>Облик ' +
                  (i ? "II" : "I"),
                "look",
                i,
                p.face === i ? "selected" : "",
              ),
            )
            .join("") +
          btn("Тон " + (p.tint + 1) + "/6", "tone") +
          "</div>" +
          '<div class="divider">Кем вы были до поступления?</div><div class="professions">' +
          roles
            .map(([name], i) =>
              btn(
                pic("role" + i) + name,
                "role",
                i,
                p.role === i ? "selected" : "",
              ),
            )
            .join("") +
          '</div><p class="ability"><b>' +
          roles[p.role][1] +
          "</b> · " +
          roles[p.role][2] +
          " Раз за бой.</p>" +
          btn(p.created ? "Сохранить" : "Создать героя", "edit", 0, "primary") +
          '<div class="links">' +
          (p.created || p.xp ? btn("Навыки · " + s.pts, "@skills") : "") +
          (solo ? btn("Другие герои", "@slots") : "") +
          "</div>",
        true,
      );
    case "skills":
      return popup(
        "Навыки · уровень " + s.l,
        bar(p.xp % 60, 60, "#237c82", "Опыт ") +
          "<p>Свободно очков · " +
          s.pts +
          "</p>" +
          [
            "Сила · +2 к урону",
            "Стойкость · +1 к защите",
            "Живучесть · +12 здоровья",
            "Мастерство · +6 к приёму",
          ]
            .map((label, i) =>
              btn(
                pic([8, 12, 9, 11][i]) + label + "　◆ " + p.skill[i],
                "skill",
                i,
                "row",
                !s.pts,
              ),
            )
            .join("") +
          "<p>Каждый уровень даёт одно очко.</p>" +
          btn("Досье", "@edit") +
          btn("Задания", "@jobs"),
        true,
      );
    case "jobs":
      return popup(
        "Поручения Гроббса",
        "<small>За каждое поручение дают ещё 25 опыта.</small>" +
          quests
            .map(([label, ready, g], i) => {
              let done = p.claimed.includes(i);
              return btn(
                label +
                  "　" +
                  (done
                    ? "◆ Получено"
                    : (ready(p) ? "Забрать " : "") + coin + g),
                "claim",
                i,
                "row " + (ready(p) && !done ? "primary" : ""),
                done || !ready(p),
              );
            })
            .join("") +
          btn("Журнал", "@log") +
          btn("Навыки", "@skills") +
          btn("Бюро памяти", "@memory"),
      );
    case "decor":
      return popup(
        "Обустройство",
        btn("Интерьеры", "@themes", p.ward, "primary") +
          btn("Расстановка", "@arrange") +
          btn("Боссы", "@hunts") +
          "<p>Мебель · " +
          coin +
          p.g +
          '</p><div class="catalog">' +
          items
            .map(([name, lore, r, v, g, k], i) => {
              if (!furnishingSlots.includes(k)) return "";
              const owned = p.inv[i],
                active = p.eq[k] === i;
              const stat = {
                5: "ОЗ",
                8: "ОЗ",
                9: "ОЗ",
                10: "опыта",
                11: "урона",
                13: "опыта",
                14: "ОЗ",
                15: "урона",
                16: "ОЗ",
                17: "урона",
                18: "защиты",
              }[k];
              return btn(
                art(i) +
                  "<span>" +
                  name +
                  "<br><small>+" +
                  v +
                  " " +
                  stat +
                  (p.eq[k] != null && !active
                    ? " · заменит " + items[p.eq[k]][0]
                    : "") +
                  "</small><br>" +
                  (active
                    ? "Убрать"
                    : owned
                      ? "Поставить"
                      : g
                        ? coin + g
                        : guardians[i - 31][0]) +
                  "</span>",
                owned ? "equip" : "buy",
                i,
                active ? "selected" : "",
                !owned && (!g || g > p.g),
              );
            })
            .join("") +
          "</div>" +
          btn("В палату", "@room"),
      );
    case "log":
      return popup(
        "Журнал обходов",
        btn("Поручения · " + p.claimed.length + "/6", "@jobs", 0, "primary") +
          pic(2, "large") +
          "<p>" +
          story() +
          "</p>" +
          [
            "В вашей истории болезни пусто. Даже диагноз украли. Найдите кочегара.",
            "В топке горят календари. Тик пересаживает понедельники тем, у кого кончились выходные.",
            "На вашем снимке виден собор. Врач просит не вдыхать колокольный звон.",
            "Ключ поворачивается в замке у вас под языком. Внизу кто-то повторяет ваши мысли.",
            "Двойник отдаёт вам пропавшую минуту. Часы ждут приказа.",
          ][p.stage] +
          '<p style="clear:both">' +
          (p.stage < 4
            ? btn("К лифту", "@map", 0, "primary")
            : p.ending
              ? ""
              : btn("Вернуть время · +25 здоровья", "ending", 1) +
                btn("Завести часы · +7 жет. за победу", "ending", 2)) +
          "</p><h3>Отличия · побед " +
          p.wins +
          "</h3>" +
          [
            ["Первая смена", p.wins],
            ["Заводчик", p.inv[7]],
            ["Коллекционер", p.inv.filter(Boolean).length >= 8],
            ["Дуэлянт", p.rating],
            ["Лицедей · 10 побед за маску", p.wins >= 10],
            ["Старожил · 20 побед за моль", p.wins >= 20],
          ]
            .map(
              ([l, x]) =>
                '<p style="opacity:' +
                (x ? 1 : 0.5) +
                '">' +
                (x ? "◆ " : "◇ ") +
                l +
                "</p>",
            )
            .join(""),
      );
    case "social":
      return popup(
        "Собрание жильцов",
        "<b>Фракция</b><p>" +
          btn("Беглецы · +2 урона", "side", 1, p.side == 1 ? "selected" : "") +
          btn(
            "Часовщики · +1 защиты",
            "side",
            2,
            p.side == 2 ? "selected" : "",
          ) +
          (solo
            ? "</p><small>Одиночная игра · прогресс хранится в браузере</small>"
            : '</p><input id="clan" placeholder="Название клана" value="' +
              p.clan +
              '" maxlength=16>' +
              btn("Создать / вступить", "clan") +
              "<p>" +
              btn("Общий босс · " + boss + " / 1000", "team", 0, "primary") +
              "</p><small>Ваш вклад " +
              p.raid +
              " урона. Здоровье общее для всех жильцов. Каждые 50 урона дают 4 жетона, последний удар приносит премию.</small><h3>Доска поединков</h3>" +
              [p, ...people]
                .sort((a, b) => b.rating - a.rating || b.xp - a.xp)
                .map(
                  (q, i) =>
                    "<div>" +
                    (i + 1) +
                    ". " +
                    q.name +
                    " · " +
                    (q.clan || "Одиночка") +
                    " · " +
                    q.rating +
                    " " +
                    (q.id == p.id ? "(вы)" : btn("Дуэль", "duel", q.id)) +
                    "</div>",
                )
                .join("") +
              "<p><small>Поединки с записями других игроков. Победа даёт 10 очков. Повтор после победы через минуту. Каждый соклановец снижает урон общего босса на 1, максимум на 5.</small></p>" +
              btn("Обновить", "get")),
      );
    default:
      return "";
  }
}
function story() {
  return [
    "Найти котельную",
    "Разыскать доктора Тика",
    "Снять печать настоятеля",
    "Встретить двойника",
    p.ending == 1
      ? "Жильцы помнят всё"
      : p.ending == 2
        ? "Часы снова идут"
        : "Решить судьбу Дома",
  ][p.stage];
}
let inspecting = false,
  target = 0;
function lift() {
  const stops = [2, 1, 0, ...(p.inv[9] ? [3] : [])];
  const keys = stops
    .map((i) =>
      btn(
        '<span class="dial">' +
          (i === 3 ? "00" : "0" + (i + 1)) +
          "</span><span>" +
          floors[i] +
          "</span>",
        i > p.stage ? "locked" : "go",
        i,
        "stop " + (i > p.stage ? "unlit" : i === p.stage ? "active" : ""),
      ),
    )
    .join("");
  return (
    '<div class="liftTitle"><small>Дом нулевого часа</small><h2>Клетка лифта</h2></div>' +
    actor(p.face, "", "status") +
    '<div class="console">' +
    keys +
    "</div>" +
    '<div class="liftRoutes">' +
    btn(pic("callbell") + "Особые боссы", "@hunts", 0, "call") +
    btn(
      pic(4) + (p.stage ? "Ночная смена " + (p.night + 1) : "Ночная смена"),
      p.stage ? "night" : "locked",
      4,
      "call " + (p.stage ? "" : "unlit"),
      p.stage && p.hp < 2,
    ) +
    "</div>" +
    '<div class="liftFoot">' +
    btn("‹ В холл", "@") +
    (p.hp < 2
      ? btn("Отдохнуть", "rest")
      : "<small>Нажмите кнопку этажа</small>") +
    "</div>"
  );
}
function arena(prize) {
  const id = prize ? result.id : target;
  const [name, place, , , hint] = guardians[id],
    { hp, power } = guardianStats(p, id);
  const open = guardianOpen(p, id);
  main.style.setProperty("--room", "url(arena" + id + ".webp)");
  return (
    '<div class="titleScene"><small>' +
    place +
    "</small><h2>" +
    (prize ? (result.won ? "Победа" : "Поражение") : name) +
    "</h2></div>" +
    (prize && result.won
      ? '<div class="relic">' + art(31 + id) + "</div>"
      : actor(6 + id, "enemy", "browse")) +
    (prize
      ? ""
      : btn("‹", "browse", (id + 2) % 3, "prev") +
        btn("›", "browse", (id + 1) % 3, "next")) +
    '<div class="caption">' +
    (prize
      ? "<b>" +
        name +
        "</b><p>" +
        result.msg +
        "</p>" +
        (result.won
          ? btn("Палата · " + wards[id + 1], "@themes", id + 1, "primary")
          : btn("Отдых", "rest")) +
        btn("Другие боссы", "@hunts")
      : "<b>Ранг " +
        (p.kills[id] + 1) +
        "　·　" +
        hp +
        " ОЗ　·　Удар " +
        power +
        "</b><p>" +
        hint +
        "</p><small>" +
        (open
          ? p.kills[id]
            ? "Трофей добыт · реванш"
            : "Награда · " + wards[id + 1]
          : "Нужны победы над «" +
            guardians[id - 1][0] +
            "» и на этаже «" +
            floors[id - 1] +
            "»") +
        "</small><div>" +
        btn("‹ К лифту", "@map") +
        (p.hp < 2
          ? btn("Отдых", "rest")
          : btn(open ? "В бой" : "Закрыто", "guardian", id, "primary", !open)) +
        "</div>") +
    "</div>"
  );
}
function landing(e) {
  const names = ["Автомат тишины", "Касса крови", "Часовой"];
  const cost = [
    "Тишина · 8 жет. за 30 здоровья",
    "Сдать 12 здоровья · +12 жет. за победу",
    "Подкупить · 10 жет. за −4 к атаке врага",
  ];
  const lines = [
    "Из автомата доносится шёпот. Кто-то по слогам произносит ваше имя.",
    "Касса принимает кровь. Свою приносить необязательно.",
    "Механический ворон готов забыть о вас за скромную плату.",
  ];
  const prop = btn(
    pic("prop" + e.r) + "<span>" + names[e.r] + "</span>",
    "inspect",
    0,
    "prop" + (e.used ? " used" : ""),
  );
  if (grid)
    return (
      '<div class="breaker"><h2>Аварийный щиток</h2><p>Зажгите все лампы. Нажатие переключает лампу и соседей по вертикали и горизонтали.</p><div class="switches">' +
      Array.from({ length: 9 }, (_, i) =>
        btn(
          '<span aria-label="Лампа ' + (i + 1) + '"></span>',
          "flip",
          i,
          e.mask & (1 << i) ? "lit" : "",
          !e.left,
        ),
      ).join("") +
      "</div><p>Ходов · " +
      e.left +
      "　|　2 заряда и +15 жет. за победу</p>" +
      btn("Заново", "resetGrid") +
      btn("Отойти", "grid") +
      "</div>"
    );
  if (inspecting)
    return (
      prop +
      '<div class="caption"><p>' +
      lines[e.r] +
      "</p>" +
      (e.used
        ? "<small>Уже использовано</small>"
        : e.r === 0 && p.hp === s.max
          ? "<small>Здоровье уже полное</small>"
          : "") +
      btn("Отойти", "inspect") +
      (e.used
        ? ""
        : btn(
            cost[e.r],
            "useProp",
            0,
            "primary",
            [p.g < 8 || p.hp >= s.max, p.hp <= 12, p.g < 10][e.r],
          )) +
      "</div>"
    );
  return (
    prop +
    (e.initial != null
      ? btn(
          pic("fusebox") +
            "<span>" +
            (e.solved ? "Сеть включена" : "Щиток") +
            "</span>",
          "grid",
          0,
          "powerBox",
          e.solved,
        )
      : "") +
    '<div class="encounter">' +
    (e.night ? "<small>Ночная смена · " + curses[e.curse] + "</small>" : "") +
    btn(
      pic("p" + (e.f === 3 ? p.face : e.f + 3)) +
        "<span>В бой · " +
        enemies[e.f] +
        " ›</span>",
      "fight",
      0,
      "challenge",
    ) +
    btn("‹ Лифт", "leave") +
    "</div>"
  );
}
function render() {
  let b = p.b,
    e = p.event,
    f = b?.f ?? e?.f,
    room = ["room", "themes", "arrange", "decor"].includes(view),
    battle = !!(b || e);
  main.className =
    b?.guardian != null ? (b.enraged ? "duelBoss enraged" : "duelBoss") : view;
  if (!battle && ["map", "hunts", "prize", "memory"].includes(view)) {
    main.classList.add("location");
    if (view === "map") main.innerHTML = lift();
    if (view === "hunts" || view === "prize")
      main.innerHTML = arena(view === "prize");
    if (view === "memory") main.innerHTML = panel();
    return;
  }
  if (e)
    main.classList.add(
      "landing",
      "location",
      grid ? "wiring" : inspecting ? "examining" : "walking",
    );
  const theme = view === "themes" ? preview : p.ward;
  if (room && !theme) main.classList.add("infirmary");
  const backdrop =
    b?.guardian != null
      ? "arena" + b.guardian
      : battle
        ? "r" + ((f + 1) % 4)
        : room
          ? roomFile(theme)
          : view === "shop" && !wardrobe
            ? "curios"
            : ["log", "memory", "jobs", "hunts"].includes(view)
              ? "archive"
              : "h";
  main.style.setProperty("--scene", "url(" + backdrop + ".webp)");
  if (view === "shop" && !wardrobe) main.classList.add("curios");
  if (view === "themes") {
    const unlocked = !preview || p.kills[preview - 1];
    main.innerHTML =
      '<div class="designer"><b>' +
      wards[preview] +
      "</b><br>" +
      wards
        .map((name, i) =>
          btn(pic(roomFile(i)), "preview", i, i === preview ? "selected" : ""),
        )
        .join("") +
      "<br>" +
      (unlocked
        ? btn("Выбрать", "ward", preview, "primary")
        : btn("Победить · " + guardians[preview - 1][0], "@hunts")) +
      btn("Назад", "@decor") +
      "</div>";
    return;
  }
  if (view === "arrange") {
    const keys = furnishingSlots.filter((k) => p.eq[k] != null);
    if (!keys.includes(moving)) moving = keys[0];
    main.innerHTML =
      '<div class="stage">' +
      furniture() +
      '</div><div class="designer"><small>' +
      (keys.length
        ? "Выберите предмет, затем место для его основания"
        : "Сначала поставьте мебель") +
      '</small><br><select aria-label="Предмет">' +
      keys
        .map(
          (k) =>
            '<option value="' +
            k +
            '" ' +
            (k === moving ? "selected" : "") +
            ">" +
            items[p.eq[k]][0] +
            "</option>",
        )
        .join("") +
      "</select>" +
      btn("Сброс", "tidy") +
      btn("Готово", "@room", 0, "primary") +
      "</div>";
    $("select").onchange = (ev) => {
      moving = Number(ev.target.value);
      render();
    };
    return;
  }
  if (view === "edit" && !battle) {
    main.innerHTML = actor(p.face) + panel();
    $(".actor").disabled = true;
    const heading = $("section h2");
    heading.insertAdjacentHTML(
      "beforebegin",
      '<div class="seal"><img src="moth.svg" alt="Moth Demienne"></div><small class="gameTitle">Дом Нулевого часа</small>',
    );
    return;
  }
  main.style.setProperty("--room", "var(--scene)");
  if (view === "shop" && wardrobe && sel < 19) sel = 19;
  main.innerHTML =
    "<header><small>Дом нулевого часа</small>" +
    (b?.guardian != null
      ? guardians[b.guardian][1]
      : battle
        ? floors[f]
        : room
          ? wards[theme]
          : "Приёмный зал") +
    "</header>" +
    btn(
      '<span class="portrait" style="--pic:url(p' +
        p.face +
        '.webp)"><b>' +
        s.l +
        '</b></span><span class="info">' +
        p.name +
        (s.pts ? " <b>+" + s.pts + "</b>" : "") +
        bar(p.hp, s.max, "#a72318") +
        bar(p.xp % 60, 60, "#267f85", "XP ") +
        "</span>",
      battle ? "status" : "@edit",
      0,
      "profile",
    ) +
    '<div class="tools">' +
    btn(coin + p.g, battle ? "status" : "@shop") +
    btn(
      pic(9).replace("<img", '<img style="height:1.55em"') + " " + p.inv[1],
      "heal",
    ) +
    btn(
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9H6L12 4V20L6 15H2Z M' +
        (muted ? "16 9l6 6m0 -6l-6 6" : "16 8q4 4 0 8M19 5q7 7 0 14") +
        '"/></svg>',
      "sound",
    ) +
    "</div>" +
    actor(p.face, "", battle ? "status" : "@edit");
  if (b)
    main.innerHTML +=
      actor(b.face, "enemy", "intent") +
      '<div class="foe plate">' +
      b.name +
      (b.guardian != null ? (b.enraged ? " · II" : " · I") : "") +
      bar(b.hp, b.max, "#962416") +
      "<b>" +
      (heavyTurn(b)
        ? ["Якорь", "Поклон", "Затмение"][b.guardian] || "Мощный удар"
        : "Атака") +
      " · " +
      guardianPower(b) * (heavyTurn(b) ? 3 : 1) +
      "</b><br><small>" +
      (b.guardian != null
        ? guardians[b.guardian][4]
        : b.night
          ? curses[b.curse]
          : b.team
            ? "Вклад всех жильцов"
            : b.f == 1
              ? "Лечится при мощном ударе"
              : b.f == 3
                ? "Ослабляет разряд"
                : "Парирование даёт заряд") +
      '</small></div><div class="fight">' +
      btn("Удар", "hit", 0, "primary") +
      btn(b.block ? "Передышка" : "Парировать", "hit", 1, "", b.block) +
      btn("Разряд " + b.focus + "/2", "hit", 2, "", b.focus < 2) +
      btn(
        roles[p.role][1],
        "hit",
        3,
        "special",
        b.used || (p.role === 2 && p.hp <= 10),
      ) +
      btn("Уйти", "leave") +
      "</div>";
  else if (e) main.innerHTML += landing(e);
  else {
    if (room)
      main.innerHTML +=
        '<div class="stage">' +
        furniture() +
        "</div>" +
        (view === "room"
          ? '<div class="wardNav">' +
            btn("Отдых", "rest") +
            btn("Бюро памяти", "@memory") +
            btn("Обустройство", "@decor", 0, "primary") +
            btn("В холл", "@") +
            "</div>"
          : "");
    else if (!view)
      main.innerHTML +=
        '<div class="glow"></div>' +
        actor(2, "merchant", "@shop") +
        tag("Моя палата", "@room", 13, 45, 19, 40) +
        tag("Лифт", "@map", 50, 40, 50, 48) +
        tag("Торговец", "@shop", 80, 33, 81, 40) +
        '<aside data-a="@log"><small>◆　Текущее дело</small>' +
        story() +
        "<br>" +
        btn(
          "Задания" +
            (quests.some((q, i) => q[1](p) && !p.claimed.includes(i))
              ? " ◆"
              : ""),
          "@jobs",
        ) +
        (s.pts ? btn("Навыки +" + s.pts, "@skills") : "") +
        "</aside>";
    main.innerHTML +=
      "<nav>" +
      nav.map(([l, a, i]) => btn(pic(i) + l, "@" + a)).join("") +
      "</nav>" +
      panel();
  }
  $(".tools button:last-child").title = muted
    ? "Включить звук"
    : "Выключить звук";
}
main.onclick = async (ev) => {
  let el = ev.target.closest("[data-a]");
  if (busy) return;
  if (
    view === "arrange" &&
    !el &&
    moving != null &&
    !ev.target.closest(".designer")
  ) {
    const r = $(".stage").getBoundingClientRect();
    const x = Math.min(
      95,
      Math.max(5, Math.round(((ev.clientX - r.left) * 100) / r.width)),
    );
    const y = Math.min(
      92,
      Math.max(25, Math.round(((ev.clientY - r.top) * 100) / r.height)),
    );
    return action("place", moving, [x, y]);
  }
  if (!el) return;
  let a = el.dataset.a,
    i = Number(el.dataset.i || 0);
  if (a == "sound") {
    muted = !muted;
    localStorage.quiet = +muted;
    if (muted) music.pause();
    sound(a);
    render();
    return;
  }
  sound(a);
  if (a === "inspect") {
    inspecting = !inspecting;
    render();
    return;
  }
  if (a === "locked") {
    return note(
      i === 4
        ? "Пройдите котельную для ночной смены"
        : "Сначала пройдите этаж «" + floors[i - 1] + "»",
    );
  }
  if (a === "browse") {
    target = i;
    render();
    return;
  }
  if (a === "@hunts")
    target = Math.min(2, p.kills.filter(Boolean).length, p.stage);
  if (a === "go" && p.hp < 2) return note("Сначала отдохните в палате");
  if (a === "category") {
    wardrobe = !!i;
    sel = wardrobe ? 19 : 1;
    render();
    return;
  }
  if (a === "grid") {
    grid = !grid;
    render();
    return;
  }
  if (a === "switch") {
    slot = i;
    localStorage.setItem(baseKey + ".active", slot);
    first = true;
    view = "";
    sel = 0;
    grid = false;
    return action("get");
  }
  if (a === "@shop") {
    wardrobe = true;
    sel = 19;
  }
  if (a === "piece") {
    moving = i;
    render();
    return;
  }
  if (a === "preview") {
    preview = i;
    render();
    return;
  }
  if (a === "@themes") preview = i;
  if (a == "status") return note("Урон " + s.atk + " · Защита " + s.def);
  if (a === "intent" && p.b?.guardian != null)
    return note(guardians[p.b.guardian][4]);
  if (a == "intent") return note(roles[p.role][1] + " · " + roles[p.role][2]);
  if (
    a === "edit" &&
    $("input").value.trim() &&
    !/^[а-яёa-z0-9 -]{2,16}$/i.test($("input").value.trim())
  )
    return note("Имя · от 2 до 16 букв, цифр, пробелов или дефисов");
  if (a == "edit" || a == "clan")
    return action(
      a,
      a == "edit" ? p.face + 2 * p.tint + 72 * p.role : 0,
      $("input").value.trim() ||
        (a === "edit" ? (p.face ? "Ада" : "Марк") : ""),
    );
  if (["look", "tone", "role", "random"].includes(a)) {
    let n = $("input").value;
    if (a === "random") {
      const rand = (n) => Math.floor(Math.random() * n);
      p.face = rand(2);
      p.tint = rand(6);

      p.role = rand(3);
      n = (
        p.face
          ? ["Ада", "Агата", "Вера", "Нора"]
          : ["Лев", "Рувим", "Феликс", "Марк"]
      )[rand(4)];
    } else if (a === "role") p.role = i;
    else if (a == "look") p.face = i;
    else p.tint = (p.tint + 1) % 6;
    render();
    $("input").value = n;
    return;
  }
  if (a == "select") {
    note("");
    sel = i;
    render();
    return;
  }
  if (a.startsWith("@")) {
    note("");
    let old = view;
    view = a.slice(1);
    if (view == "social" || old == "edit") await action("get");
    else render();
    return;
  }
  action(a, i);
};
document.onkeydown = (e) => {
  if (e.key === "Escape" && (grid || inspecting)) {
    grid = inspecting = false;
    render();
    return;
  }
  if (e.key === "Escape" && view === "hunts") {
    view = "map";
    render();
    return;
  }
  if (e.key == "Escape" && view) {
    view = "";
    action("get");
  }
};
action("get");

const credits = document.querySelector("#credits");
document.addEventListener(
  "click",
  (event) => {
    if (credits.open && !credits.contains(event.target)) {
      event.preventDefault();
      event.stopPropagation();
      credits.open = false;
    }
  },
  true,
);
document.addEventListener(
  "keydown",
  (event) => {
    if (event.key === "Escape") credits.open = false;
  },
  true,
);
