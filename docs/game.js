import { fresh, play } from "./rules.js?v=4b7dd747de5a";
const solo = !document.body.hasAttribute("data-online");
const baseKey = "house-of-zero-hour.v1";
let slot = Number(localStorage.getItem(baseKey + ".active")) || 0;
const saveKey = (i) => baseKey + (i ? "." + i : "");
let wardrobe = true,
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
  quests,
  roles,
  curses,
  heavyTurn,
} from "./data.js?v=1af38244492d";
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
    if (a === "night") view = "";
    if (a === "buy" && i >= 19) {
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
      note(i >= 19 ? "Костюм куплен и надет" : "Покупка в личных вещах");
    if (a == "edit")
      note(
        p.name +
          " · " +
          roles[p.role][0] +
          " · Откройте лавку или выберите этаж",
      );
    if (data.msg) note(data.msg);
    render();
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
    8, 9, 10, 11, 12, 13, 14, 15, 7, 3, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25,
    26, 27, 28, 29, 30,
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
  if (shop) ids = ids.filter((i) => (wardrobe ? i >= 19 : i < 19));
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
                k == 5 || (k >= 8 && k < 12)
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
function panel() {
  switch (view) {
    case "bag":
    case "shop":
      return stock(view == "shop");
    case "memory": {
      const m = p.memory;
      return popup(
        "Бюро воспоминаний",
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
          btn("В палату", "@room"),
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
    case "map":
      return popup(
        "Клетка лифта",
        floors
          .map((f, i) =>
            i == 3 && !p.inv[9]
              ? ""
              : btn(
                  pic([4, 9, 13, 3][i]) +
                    (i == 3 ? "00" : "0" + (i + 1)) +
                    "　" +
                    f +
                    "　<small>" +
                    (i > p.stage
                      ? "Закрыто"
                      : i < p.stage
                        ? "Пройдено"
                        : "Исследовать") +
                    "</small>",
                  "go",
                  i,
                  "row " + (p.stage == i ? "primary" : ""),
                  i > p.stage || p.hp < 2,
                ),
          )
          .join("") +
          (p.hp < 2
            ? btn("Восстановить силы", "rest")
            : "<small>Победите хранителя, чтобы подняться выше.</small>") +
          (p.stage
            ? btn(
                pic(5) +
                  "Ночная смена № " +
                  (p.night + 1) +
                  "<br><small>" +
                  curses[p.night % 3] +
                  "</small>",
                "night",
                0,
                "row night",
                p.hp < 2,
              )
            : "<p>После первой победы откроются ночные смены.</p>"),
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
function render() {
  let b = p.b,
    e = p.event,
    f = b?.f ?? e?.f,
    room = view == "room",
    battle = !!(b || e);
  main.className = view;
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
  main.style.setProperty(
    "--room",
    "url(" + (battle ? "r" + ((f + 1) % 4) : room ? "r0" : "h") + ".webp)",
  );
  if (view === "shop" && wardrobe && sel < 19) sel = 19;
  main.innerHTML =
    "<header><small>Дом нулевого часа</small>" +
    (battle ? floors[f] : room ? "Палата № " + p.id : "Приёмный зал") +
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
      bar(b.hp, b.max, "#962416") +
      "<b>" +
      (heavyTurn(b) ? "Мощный удар" : "Атака") +
      " · " +
      b.power * (heavyTurn(b) ? 3 : 1) +
      "</b><br><small>" +
      (b.night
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
  else if (e && grid)
    main.innerHTML += popup(
      "Аварийный щиток",
      "<p>Зажгите все девять ламп. Кнопка переключает себя и соседей по вертикали и горизонтали.</p>" +
        '<div class="switches">' +
        Array.from({ length: 9 }, (_, i) =>
          btn(
            e.mask & (1 << i) ? "◆" : "◇",
            "flip",
            i,
            e.mask & (1 << i) ? "lit" : "",
            !e.left,
          ),
        ).join("") +
        "</div>" +
        "<p>Ходов осталось · " +
        e.left +
        "</p>" +
        btn("Заново", "resetGrid") +
        btn("Назад", "grid"),
      false,
      false,
    );
  else if (e)
    main.innerHTML += popup(
      e.night ? "Ночная смена № " + (p.night + 1) : floors[f],
      (e.night
        ? "<b>" +
          curses[e.curse] +
          "</b><p>Усиленный противник · повышенная награда</p>"
        : "") +
        (e.initial != null
          ? e.solved
            ? "<p>Щиток восстановлен · 2 заряда и +15 жетонов за победу</p>"
            : btn(
                "Починить щиток · 2 заряда и +15 жет. за победу",
                "grid",
                0,
                "puzzleLink",
              )
          : "") +
        "<p>" +
        [
          "Автомат продаёт восемь минут тишины. Внутри кто-то шепчет вашу фамилию.",
          "В кассе принимают кровь. Свою приносить необязательно.",
          "У поста охраны дремлет заводной ворон. Он готов забыть о вас за скромную плату.",
        ][e.r] +
        "</p>" +
        btn(
          [
            "Тишина · −8 жет. +30 здоровья",
            "Сдать кровь · −12 здоровья, +12 жет. за победу",
            "Подкупить · −10 жет. −4 атаки врага",
          ][e.r],
          "fight",
          1,
        ) +
        btn("Пройти к бою", "fight", 0, "primary") +
        btn("Назад", "leave"),
      false,
      false,
    );
  else {
    if (room)
      main.innerHTML +=
        [5, 8, 9, 10, 11]
          .map((k) => (p.eq[k] ? pic(imageIds[p.eq[k]], "furn f" + k) : ""))
          .join("") +
        tag("Бюро памяти", "@memory", 48, 61, 73, 53) +
        tag("Отдохнуть", "rest", 18, 47, 19, 37) +
        tag("Обустройство", "@decor", 64, 40, 74, 40) +
        tag("В холл", "@", 86, 65, 75, 68);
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
  if (!el || busy) return;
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
  if (a == "@decor") {
    wardrobe = false;
    sel =
      [8, 13, 14, 15, 18].find((j) => p.inv[j] && !p.eq[items[j][5]]) ??
      [8, 13, 14, 15, 18].find((j) => !p.inv[j]) ??
      8;
    view = p.inv[sel] ? "bag" : "shop";
    render();
    return;
  }
  if (a == "status") return note("Урон " + s.atk + " · Защита " + s.def);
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
