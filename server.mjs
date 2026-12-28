import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { fresh, check, play } from "./docs/rules.js";
import { items } from "./docs/data.js";
const db = new DatabaseSync(process.env.DB || "house.sqlite");
db.exec(
  "create table if not exists players(token text primary key,data text);create table if not exists raid(hp integer);insert into raid select 1000 where not exists(select 1 from raid)",
);
createServer(async (req, res) => {
  try {
    if (req.url != "/api") {
      const path = req.url.split("?")[0];
      let file = path == "/" ? "index.html" : path.slice(1);
      check(/^[\w-]+\.(js|css|html|mp3|ttf|svg|webp)$/.test(file));
      res.setHeader(
        "Content-Type",
        {
          js: "text/javascript",
          css: "text/css",
          html: "text/html",
          mp3: "audio/mpeg",
          ttf: "font/ttf",
          svg: "image/svg+xml",
          webp: "image/webp",
        }[file.split(".")[1]],
      );
      if (file === "index.html")
        return res.end(
          readFileSync("docs/index.html", "utf8").replace(
            "<body>",
            "<body data-online>",
          ),
        );
      return res.end(readFileSync("docs/" + file));
    }
    check(
      req.method == "POST" && req.headers["content-type"] == "application/json",
    );
    let raw = "";
    for await (let c of req) {
      raw += c;
      check(raw.length < 1500);
    }
    let { a, i = 0, t } = JSON.parse(raw);
    check(Number.isInteger(i));
    let token = req.headers.cookie?.match(/(?:^|; )sid=([\w-]+)/)?.[1],
      row = db
        .prepare("select rowid,data from players where token=?")
        .get(token || "");
    if (!row) {
      token = randomUUID();
      let id = db
        .prepare("insert into players values(?,?)")
        .run(token, JSON.stringify(fresh())).lastInsertRowid;
      row = { rowid: id, data: JSON.stringify(fresh()) };
      res.setHeader(
        "Set-Cookie",
        "sid=" +
          token +
          "; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000",
      );
    }
    let p = JSON.parse(row.data);
    p.id = row.rowid;
    while (p.inv.length < items.length) p.inv.push(0);
    let all =
      a == "duel" || a == "get" || a == "clan" || a == "team"
        ? db
            .prepare("select rowid,data from players")
            .all()
            .map((r) => ({ ...JSON.parse(r.data), id: r.rowid }))
        : [];
    let msg = play(p, a, i, t, all, db);
    db.prepare("update players set data=? where token=?").run(
      JSON.stringify(p),
      token,
    );
    if (p.memory) {
      const m = p.memory;
      m.deck = m.deck.map((id, i) =>
        m.open.includes(i) || m.found.includes(i) ? id : null,
      );
    }
    res.end(
      JSON.stringify({
        p,
        msg,
        people: all
          .filter((q) => q.id != p.id)
          .map(({ id, name, rating, clan, xp }) => ({
            id,
            name,
            rating,
            clan,
            xp,
          })),
        boss: db.prepare("select hp from raid").get().hp,
      }),
    );
  } catch (e) {
    res.writeHead(400);
    res.end("{}");
  }
}).listen(3000, "0.0.0.0");
