import { fresh, play } from "./rules.js";
const solo = !document.body.hasAttribute("data-online");
function localAction(a, i, t) {
  const key = "house-of-zero-hour.v1";
  const player = JSON.parse(localStorage.getItem(key)) || {...fresh(), id:1};
  if (["duel","clan","team"].includes(a)) return {ok:false};
  let msg;
  try { msg = play(player, a, i, t, []); }
  catch { return {ok:false}; }
  localStorage.setItem(key, JSON.stringify(player));
  return {ok:true, json:()=>({p:player,msg,people:[]})};
}
import { stats, items, floors } from "./data.js";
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
    let r = solo ? localAction(a,i,t) : await fetch("/api", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ a, i, t }),
    });
    if (!r.ok)
      return note("Проверьте запас жетонов, здоровье и введённое имя.");
    let data = await r.json();
    p = data.p;
    s = stats(p);
    boss = data.boss;
    if (["get", "clan", "duel"].includes(a)) people = data.people;
    if (["go", "fight", "leave", "team", "duel", "hit", "edit"].includes(a))
      view = "";
    if (a == "rest") view = "room";
    if (a == "buy") note("Покупка в личных вещах");
    if (a == "edit") note("Личное дело обновлено");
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
    8, 9, 10, 11, 12, 13, 14, 15, 7, 3, 16, 17, 18, 19, 20, 21, 22, 23, 24,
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
  let e = p.eq,
    hero = !c;
  return (
    '<button aria-label="' +
    (hero ? "Герой" : "Собеседник") +
    '" class="actor ' +
    c +
    '" data-a="' +
    a +
    '"><span class="body" style="scale:' +
    (hero ? [1, 0.86, 1.14, 1.24, 0.95, 1.09][p.build || 0] : 1) +
    ' 1"><img class="base" src="p' +
    face +
    '.webp" style="filter:hue-rotate(' +
    (hero ? p.tint * 57 : 0) +
    'deg)">' +
    (hero
      ? '<span class="blink"></span>' +
        (e[7] ? pic(imageIds[e[7]], "mask face" + face) : "") +
        (e[2] ? pic(e[2] + 8, "hat") : "") +
        (e[3] ? pic(14, "scarf") : "") +
        (e[0] != null ? pic(e[0] + 8, "weapon") : "") +
        (e[4] ? pic(imageIds[e[4]], "pet") : "")
      : "") +
    "</span></button>"
  );
}
function stock(shop) {
  let ids = items
    .map((_, i) => i)
    .filter((i) => (shop ? items[i][4] : p.inv[i]));
  if (!ids.includes(sel)) sel = ids[0];
  let [name, lore, r, v, price, k] = items[sel],
    n = p.up[sel] || 0,
    worn = p.eq[k] == sel;
  return popup(
    shop ? "Лавка Гроббса" : "Личные вещи",
    ids
      .map((i) =>
        btn(
          art(i) +
            "<b>" +
            (i == 1 ? p.inv[i] : p.eq[items[i][5]] == i ? "◆" : "") +
            "</b>",
          "select",
          i,
          "slot " + (i == sel ? "selected" : ""),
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
                k == 5 || k >= 8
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
              ([0, 2, 3].includes(k) && n < 5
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
      btn(shop ? "Мои вещи" : "В лавку", shop ? "@bag" : "@shop"),
    true,
  );
}
function panel() {
  switch (view) {
    case "bag":
    case "shop":
      return stock(view == "shop");
    case "edit":
      return popup(
        "Личное дело № " + p.id,
        '<input id="name" maxlength=16 value="' +
          p.name +
          '"><p>' +
          btn("Облик I", "look", 0, p.face ? "" : "selected") +
          btn("Облик II", "look", 1, p.face ? "selected" : "") +
          btn("Тон " + (p.tint + 1) + "/6", "tone") +
          btn("Телосложение " + ((p.build || 0) + 1) + "/6", "build") +
          "</p>" +
          btn("Сохранить героя", "edit", 0, "primary") +
          "<p>Уровень " +
          s.l +
          " · Свободно очков " +
          s.pts +
          "</p>" +
          btn("Урон " + s.atk + "  +", "skill", 0, "", !s.pts) +
          btn("Защита " + s.def + "  +", "skill", 1, "", !s.pts) +
          "<p><small>За уровень даётся одно очко. Урон растёт на 2, защита на 1.</small></p>" +
          btn(solo ? "Фракции" : "Фракции и кланы", "@social"),
        true,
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
            : "<small>Победите хранителя, чтобы подняться выше.</small>"),
      );
    case "log":
      return popup(
        "Журнал обходов",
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
          (solo ? "</p><small>Одиночная игра · прогресс хранится в браузере</small>" : '</p><input id="clan" placeholder="Название клана" value="' +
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
  main.style.setProperty(
    "--room",
    "url(" + (battle ? "r" + ((f + 1) % 4) : room ? "r0" : "h") + ".webp)",
  );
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
      (b.turn % 3 == 2 ? "Мощный удар" : "Атака") +
      " · " +
      b.power * (b.turn % 3 == 2 ? 3 : 1) +
      "</b><br><small>" +
      (b.team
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
      btn("Уйти", "leave") +
      "</div>";
  else if (e)
    main.innerHTML += popup(
      floors[f],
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
  if (a == "@decor") {
    sel =
      [8, 13, 14, 15, 18].find((j) => p.inv[j] && !p.eq[items[j][5]]) ??
      [8, 13, 14, 15, 18].find((j) => !p.inv[j]) ??
      8;
    view = p.inv[sel] ? "bag" : "shop";
    render();
    return;
  }
  if (a == "status") return note("Урон " + s.atk + " · Защита " + s.def);
  if (a == "intent") return note("Парирование блокирует удар и даёт заряд.");
  if (a == "edit" || a == "clan")
    return action(
      a,
      a == "edit" ? p.face + 2 * p.tint + 12 * (p.build || 0) : 0,
      $("input").value,
    );
  if (a == "look" || a == "tone" || a == "build") {
    let n = $("input").value;
    if (a == "look") p.face = i;
    else if (a == "build") p.build = ((p.build || 0) + 1) % 6;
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
document.addEventListener("click", event => {
  if (credits.open && !credits.contains(event.target)) {
    event.preventDefault();
    event.stopPropagation();
    credits.open = false;
  }
}, true);
document.addEventListener("keydown", event => {
  if (event.key === "Escape") credits.open = false;
}, true);
