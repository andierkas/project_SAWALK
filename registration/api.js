const express = require("express");
const path = require("path");
const crypto = require("crypto");
const Database = require("better-sqlite3");
const config = { ...require("./config") };

if (process.env.SAWALK_DEMO_ADMIN_LOGIN && process.env.SAWALK_DEMO_ADMIN_PASSWORD) {
  config.adminLogin = process.env.SAWALK_DEMO_ADMIN_LOGIN;
  config.adminPassword = process.env.SAWALK_DEMO_ADMIN_PASSWORD;
}

const router = express.Router();
const cors = require("cors");

const fs = require("fs");
const multer = require("multer");

router.use(
  cors({
    origin: true,
    credentials: true
  })
);

const dbPath = process.env.DB_PATH
  ? path.resolve(__dirname, process.env.DB_PATH)
  : path.join(__dirname, "teams.db");

const db = new Database(dbPath);
console.log(`База данных: ${dbPath}`);
db.pragma("journal_mode = WAL");

db.exec(`
  CREATE TABLE IF NOT EXISTS teams (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    created_at TEXT DEFAULT (datetime('now', 'localtime')),
    team_name TEXT NOT NULL,
    player_1 TEXT NOT NULL,
    group_1 TEXT NOT NULL,
    tg_cap TEXT NOT NULL,
    vk_cap TEXT NOT NULL,
    player_2 TEXT NOT NULL,
    group_2 TEXT NOT NULL,
    player_3 TEXT NOT NULL,
    group_3 TEXT NOT NULL,
    player_4 TEXT NOT NULL,
    group_4 TEXT NOT NULL,
    player_5 TEXT,
    group_5 TEXT,
    player_6 TEXT,
    group_6 TEXT,
    status TEXT NOT NULL DEFAULT 'new',
    login TEXT,
    password_hash TEXT,
    verified_at TEXT
  )
`);

// Миграция старой базы: добавляем недостающие колонки
const existing = db.prepare("PRAGMA table_info(teams)").all().map((c) => c.name);
const addColumn = (name, ddl) => {
  if (!existing.includes(name)) db.exec(`ALTER TABLE teams ADD COLUMN ${ddl}`);
};
addColumn("status", "status TEXT NOT NULL DEFAULT 'new'");
addColumn("login", "login TEXT");
addColumn("password_hash", "password_hash TEXT");
addColumn("verified_at", "verified_at TEXT");

db.exec("CREATE UNIQUE INDEX IF NOT EXISTS idx_teams_login ON teams(login) WHERE login IS NOT NULL");

db.pragma("foreign_keys = ON");

const reviewerSchema = fs.readFileSync(
  path.join(__dirname, "reviewer-schema.sql"),
  "utf8"
);
db.exec(reviewerSchema);

const answerSchema = fs.readFileSync(
  path.join(__dirname, "answer-schema.sql"),
  "utf8"
);
db.exec(answerSchema);

const berealSchema = fs.readFileSync(
  path.join(__dirname, "bereal-schema.sql"),
  "utf8"
);
db.exec(berealSchema);

const berealEventColumns = db.prepare(
  "PRAGMA table_info(bereal_events)"
).all().map((column) => column.name);

if (!berealEventColumns.includes("reference_photo_path")) {
  db.exec("ALTER TABLE bereal_events ADD COLUMN reference_photo_path TEXT");
}







const str = (v) => String(v == null ? "" : v).trim();

const REQUIRED = [
  "team_name",
  "player_1", "group_1",
  "tg_cap", "vk_cap",
  "player_2", "group_2",
  "player_3", "group_3",
  "player_4", "group_4"
];

function pickTeam(body) {
  return {
    team_name: str(body.team_name),
    player_1: str(body.player_1),
    group_1: str(body.group_1),
    tg_cap: str(body.tg_cap),
    vk_cap: str(body.vk_cap),
    player_2: str(body.player_2),
    group_2: str(body.group_2),
    player_3: str(body.player_3),
    group_3: str(body.group_3),
    player_4: str(body.player_4),
    group_4: str(body.group_4),
    player_5: str(body.player_5) || null,
    group_5: str(body.group_5) || null,
    player_6: str(body.player_6) || null,
    group_6: str(body.group_6) || null
  };
}

function safeEqual(a, b) {
  const A = Buffer.from(String(a));
  const B = Buffer.from(String(b));
  return A.length === B.length && crypto.timingSafeEqual(A, B);
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789";

function generatePassword(length = 12) {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += ALPHABET[crypto.randomInt(ALPHABET.length)];
    if (i % 4 === 3 && i < length - 1) out += "-";
  }
  return out;
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function checkPassword(password, stored) {
  const [salt, hash] = String(stored || "").split(":");
  if (!salt || !hash) return false;
  const expected = Buffer.from(hash, "hex");
  const actual = crypto.scryptSync(password, salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

const TRANSLIT = {
  а: "a", б: "b", в: "v", г: "g", д: "d", е: "e", ё: "e", ж: "zh", з: "z",
  и: "i", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r",
  с: "s", т: "t", у: "u", ф: "f", х: "h", ц: "c", ч: "ch", ш: "sh", щ: "sch",
  ъ: "", ы: "y", ь: "", э: "e", ю: "yu", я: "ya"
};

function slugify(value) {
  return String(value || "")
    .toLowerCase()
    .split("")
    .map((ch) => (TRANSLIT[ch] !== undefined ? TRANSLIT[ch] : ch))
    .join("")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 20);
}

function makeLogin(team) {
  const base = slugify(team.team_name) || "team";
  let login = `${base}-${team.id}`;
  let n = 1;
  while (db.prepare("SELECT 1 FROM teams WHERE login = ? AND id <> ?").get(login, team.id)) {
    login = `${base}-${team.id}-${n++}`;
  }
  return login;
}

function publicTeam(row) {
  if (!row) return null;
  const { password_hash, ...rest } = row;
  return { ...rest, has_password: Boolean(password_hash) };
}

/* ---------------- сессии ---------------- */

const sessions = new Map();
const TTL = (config.sessionTtlHours || 12) * 3600 * 1000;

function parseCookies(req) {
  const out = {};
  String(req.headers.cookie || "").split(";").forEach((part) => {
    const i = part.indexOf("=");
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  });
  return out;
}

function createSession(data) {
  const token = crypto.randomBytes(32).toString("hex");
  sessions.set(token, { ...data, expires: Date.now() + TTL });
  return token;
}

function getSession(req, type) {
  const cookieNames = {
    admin: "admin_session",
    team: "team_session",
    reviewer: "reviewer_session"
  };
  const cookieName = cookieNames[type];
  if (!cookieName) return null;

  const token = parseCookies(req)[cookieName];
  if (!token) return null;
  const session = sessions.get(token);
  if (!session || session.type !== type) return null;
  if (session.expires < Date.now()) {
    sessions.delete(token);
    return null;
  }
  return { token, ...session };
}

function setCookie(res, name, token, maxAgeSeconds) {
  const forwardedProto = res.req?.headers?.["x-forwarded-proto"];
  const securePart = res.req?.secure || forwardedProto === "https" ? "; Secure" : "";
  res.setHeader(
    "Set-Cookie",
    `${name}=${token}; HttpOnly; Path=/; SameSite=Strict${securePart}; Max-Age=${maxAgeSeconds}`
  );
}

function dropTeamSessions(teamId) {
  for (const [token, session] of sessions) {
    if (session.type === "team" && session.teamId === teamId) sessions.delete(token);
  }
}

setInterval(() => {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (session.expires < now) sessions.delete(token);
  }
}, 10 * 60 * 1000).unref();

function requireAdmin(req, res, next) {
  if (!getSession(req, "admin")) {
    return res.status(401).json({ ok: false, error: "Требуется вход администратора" });
  }
  next();
}

function requireTeam(req, res, next) {
  const session = getSession(req, "team");
  if (!session) return res.status(401).json({ ok: false, error: "Требуется вход команды" });
  req.teamId = session.teamId;
  next();
}

// Защита от перебора паролей
const attempts = new Map();
function tooManyAttempts(key, limit = 8, windowMs = 10 * 60 * 1000) {
  const now = Date.now();
  const record = attempts.get(key);
  if (!record || record.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + windowMs });
    return false;
  }
  record.count += 1;
  return record.count > limit;
}

/* ---------------- приём заявок (как было) ---------------- */

router.post("/teams", (req, res) => {
  try {
    const body = req.body || {};
    const missing = REQUIRED.filter((field) => !str(body[field]));

    if (missing.length) {
      return res.status(400).json({
        ok: false,
        error: `Не заполнены обязательные поля: ${missing.join(", ")}`
      });
    }

    const team = pickTeam(body);

    db.prepare(`
      INSERT INTO teams (
        team_name, player_1, group_1, tg_cap, vk_cap,
        player_2, group_2, player_3, group_3, player_4, group_4,
        player_5, group_5, player_6, group_6
      ) VALUES (
        @team_name, @player_1, @group_1, @tg_cap, @vk_cap,
        @player_2, @group_2, @player_3, @group_3, @player_4, @group_4,
        @player_5, @group_5, @player_6, @group_6
      )
    `).run(team);

    res.json({ ok: true, message: "Заявка сохранена" });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

/* ---------------- админка ---------------- */

router.post("/admin/login", (req, res) => {
  const key = "admin:" + req.ip;
  if (tooManyAttempts(key)) {
    return res.status(429).json({ ok: false, error: "Слишком много попыток. Подожди 10 минут." });
  }

  const login = str((req.body || {}).login);
  const password = str((req.body || {}).password);

  if (!safeEqual(login, config.adminLogin) || !safeEqual(password, config.adminPassword)) {
    return res.status(401).json({ ok: false, error: "Неверный логин или пароль" });
  }

  attempts.delete(key);
  const token = createSession({ type: "admin" });
  setCookie(res, "admin_session", token, Math.floor(TTL / 1000));
  res.json({ ok: true });
});

router.post("/admin/logout", (req, res) => {
  const session = getSession(req, "admin");
  if (session) sessions.delete(session.token);
  setCookie(res, "admin_session", "", 0);
  res.json({ ok: true });
});

router.get("/admin/session", (req, res) => {
  res.json({ ok: true, authenticated: Boolean(getSession(req, "admin")) });
});

router.get("/admin/teams", requireAdmin, (req, res) => {
  try {
    const rows = db.prepare("SELECT * FROM teams ORDER BY id DESC").all();
    res.json(rows.map(publicTeam));
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

function readTeam(req, res) {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id < 1) {
    res.status(400).json({ ok: false, error: "Некорректный id" });
    return null;
  }
  const team = db.prepare("SELECT * FROM teams WHERE id = ?").get(id);
  if (!team) {
    res.status(404).json({ ok: false, error: "Заявка не найдена" });
    return null;
  }
  return team;
}

// Верификация: выдаём логин и пароль
router.post("/admin/teams/:id/verify", requireAdmin, (req, res) => {
  try {
    const team = readTeam(req, res);
    if (!team) return;

    if (team.status === "verified" && team.login) {
      return res.json({ ok: true, login: team.login, password: null, already: true });
    }

    const login = makeLogin(team);
    const password = generatePassword(12);

    db.prepare(`
      UPDATE teams
      SET status = 'verified',
          login = ?,
          password_hash = ?,
          verified_at = datetime('now', 'localtime')
      WHERE id = ?
    `).run(login, hashPassword(password), team.id);

    res.json({ ok: true, login, password });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

// Новый пароль (старый перестаёт работать)
router.post("/admin/teams/:id/password", requireAdmin, (req, res) => {
  try {
    const team = readTeam(req, res);
    if (!team) return;

    if (team.status !== "verified" || !team.login) {
      return res.status(400).json({ ok: false, error: "Команда ещё не верифицирована" });
    }

    const password = generatePassword(12);
    db.prepare("UPDATE teams SET password_hash = ? WHERE id = ?").run(hashPassword(password), team.id);
    dropTeamSessions(team.id);

    res.json({ ok: true, login: team.login, password });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

// Снять верификацию: доступ отзывается
router.post("/admin/teams/:id/unverify", requireAdmin, (req, res) => {
  try {
    const team = readTeam(req, res);
    if (!team) return;

    db.prepare(`
      UPDATE teams
      SET status = 'new', login = NULL, password_hash = NULL, verified_at = NULL
      WHERE id = ?
    `).run(team.id);

    dropTeamSessions(team.id);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

router.delete("/admin/teams/:id", requireAdmin, (req, res) => {
  try {
    const team = readTeam(req, res);
    if (!team) return;

    db.prepare("DELETE FROM teams WHERE id = ?").run(team.id);
    dropTeamSessions(team.id);
    res.json({ ok: true });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

/* ---------------- вход команды ---------------- */

router.post("/login", (req, res) => {
  const key = "team:" + req.ip;
  if (tooManyAttempts(key, 15)) {
    return res.status(429).json({ ok: false, error: "Слишком много попыток. Подожди 10 минут." });
  }

  const login = str((req.body || {}).login).toLowerCase();
  const password = str((req.body || {}).password);

  const team = db.prepare("SELECT * FROM teams WHERE login = ?").get(login);

  if (!team || team.status !== "verified" || !checkPassword(password, team.password_hash)) {
    return res.status(401).json({ ok: false, error: "Неверный логин или пароль" });
  }

  attempts.delete(key);
  const token = createSession({ type: "team", teamId: team.id });
  setCookie(res, "team_session", token, Math.floor(TTL / 1000));
  res.json({ ok: true, team: publicTeam(team) });
});

router.get("/me", requireTeam, (req, res) => {
  const team = db.prepare("SELECT * FROM teams WHERE id = ?").get(req.teamId);
  if (!team || team.status !== "verified") {
    return res.status(401).json({ ok: false, error: "Доступ отозван" });
  }
  res.json({ ok: true, team: publicTeam(team) });
});

router.post("/logout", (req, res) => {
  const session = getSession(req, "team");
  if (session) sessions.delete(session.token);
  setCookie(res, "team_session", "", 0);
  res.json({ ok: true });
});

router.post("/reviewer/login", (req, res) => {
  const key = "reviewer:" + req.ip;

  if (tooManyAttempts(key)) {
    return res.status(429).json({
      ok: false,
      error: "Слишком много попыток. Подожди 10 минут."
    });
  }

  const login = str((req.body || {}).login).toLowerCase();
  const password = str((req.body || {}).password);

  const reviewer = db.prepare(
    "SELECT id, login, password_hash FROM reviewers WHERE login = ?"
  ).get(login);

  if (!reviewer || !checkPassword(password, reviewer.password_hash)) {
    return res.status(401).json({
      ok: false,
      error: "Неверный логин или пароль"
    });
  }

  attempts.delete(key);

  const token = createSession({
    type: "reviewer",
    reviewerId: reviewer.id
  });

  setCookie(res, "reviewer_session", token, Math.floor(TTL / 1000));
  res.json({ ok: true, reviewer: { id: reviewer.id, login: reviewer.login } });
});

router.get("/reviewer/me", (req, res) => {
  const session = getSession(req, "reviewer");

  if (!session) {
    return res.status(401).json({
      ok: false,
      error: "Требуется вход проверяющего"
    });
  }

  const reviewer = db.prepare(
    "SELECT id, login FROM reviewers WHERE id = ?"
  ).get(session.reviewerId);

  if (!reviewer) {
    sessions.delete(session.token);
    setCookie(res, "reviewer_session", "", 0);
    return res.status(401).json({ ok: false, error: "Доступ отозван" });
  }

  res.json({ ok: true, reviewer });
});

router.post("/reviewer/logout", (req, res) => {
  const session = getSession(req, "reviewer");
  if (session) sessions.delete(session.token);

  setCookie(res, "reviewer_session", "", 0);
  res.json({ ok: true });
});

router.get("/admin/reviewers", requireAdmin, (req, res) => {
  const reviewers = db.prepare(
    "SELECT id, login FROM reviewers ORDER BY login"
  ).all();

  res.json({ ok: true, reviewers });
});

router.put("/admin/teams/:id/reviewer", requireAdmin, (req, res) => {
  const team = readTeam(req, res);
  if (!team) return;

  const reviewerId = req.body?.reviewerId;

  if (reviewerId === null) {
    db.prepare("DELETE FROM team_reviewers WHERE team_id = ?").run(team.id);
    return res.json({ ok: true });
  }

  if (team.status !== "verified") {
    return res.status(400).json({
      ok: false,
      error: "Назначить проверяющего можно только одобренной команде"
    });
  }

  if (!Number.isInteger(reviewerId) || reviewerId < 1) {
    return res.status(400).json({ ok: false, error: "Некорректный проверяющий" });
  }

  const reviewer = db.prepare(
    "SELECT id FROM reviewers WHERE id = ?"
  ).get(reviewerId);

  if (!reviewer) {
    return res.status(404).json({ ok: false, error: "Проверяющий не найден" });
  }

  db.prepare(`
    INSERT INTO team_reviewers (team_id, reviewer_id)
    VALUES (?, ?)
    ON CONFLICT(team_id) DO UPDATE SET reviewer_id = excluded.reviewer_id
  `).run(team.id, reviewerId);

  res.json({ ok: true });
});

router.get("/reviewer/teams", (req, res) => {
  const session = getSession(req, "reviewer");

  if (!session) {
    return res.status(401).json({
      ok: false,
      error: "Требуется вход проверяющего"
    });
  }

  const teams = db.prepare(`
    SELECT teams.id, teams.team_name
    FROM teams
    JOIN team_reviewers ON team_reviewers.team_id = teams.id
    JOIN reviewers ON reviewers.id = team_reviewers.reviewer_id
    WHERE reviewers.id = ? AND teams.status = 'verified'
    ORDER BY teams.team_name
  `).all(session.reviewerId);

  res.json({ ok: true, teams });
});

router.get("/admin/teams/:id/reviewer", requireAdmin, (req, res) => {
  const team = readTeam(req, res);
  if (!team) return;

  const assignment = db.prepare(
    "SELECT reviewer_id FROM team_reviewers WHERE team_id = ?"
  ).get(team.id);

  res.json({ ok: true, reviewerId: assignment?.reviewer_id ?? null });
});

const answerUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 15 * 1024 * 1024,
    files: 1,
    fields: 1,
    fieldSize: 10 * 1024
  }
}).single("photo");

const allowedPhotoTypes = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/webp", "webp"],
  ["image/heic", "heic"],
  ["image/heif", "heif"]
]);

function isValidRiddleId(id) {
  const match = /^(regular|partner|graffiti)-([1-9]\d*)$/.exec(id);

  if (!match) return false;

  const limits = {
    regular: 18,
    partner: 2,
    graffiti: 5
  };

  return Number(match[2]) <= limits[match[1]];
}

router.post("/riddles/:id/answer", requireTeam, (req, res) => {
  answerUpload(req, res, async (uploadError) => {
    if (uploadError) {
      if (uploadError.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          ok: false,
          error: "Размер фотографии не должен превышать 15 МиБ"
        });
      }

      return res.status(400).json({
        ok: false,
        error: "Не удалось принять фотографию"
      });
    }

    const riddleId = req.params.id;

    if (!isValidRiddleId(riddleId)) {
      return res.status(404).json({ ok: false, error: "Загадка не найдена" });
    }

    const answerText = str(req.body?.text);

    if (answerText.length > 5000) {
      return res.status(400).json({ ok: false, error: "Ответ слишком длинный" });
    }

    if (!riddleId.startsWith("graffiti-") && !answerText) {
      return res.status(400).json({ ok: false, error: "Введите текст ответа" });
    }

    if (!req.file) {
      return res.status(400).json({ ok: false, error: "Выберите фотографию" });
    }

    let savedPath = null;

    try {
      const { fileTypeFromBuffer } = await import("file-type");
      const fileType = await fileTypeFromBuffer(req.file.buffer);
      const extension = fileType && allowedPhotoTypes.get(fileType.mime);

      if (!extension) {
        return res.status(400).json({
          ok: false,
          error: "Разрешены фотографии JPEG, PNG, WebP и HEIC/HEIF"
        });
      }

      const uploadDir = path.join(__dirname, "uploads");
      await fs.promises.mkdir(uploadDir, { recursive: true });

      const fileName = `${crypto.randomBytes(24).toString("hex")}.${extension}`;
      savedPath = path.join(uploadDir, fileName);

      await fs.promises.writeFile(savedPath, req.file.buffer, { flag: "wx" });

      db.prepare(`
        INSERT INTO riddle_answers (team_id, riddle_id, answer_text, photo_path)
        VALUES (?, ?, ?, ?)
      `).run(
        req.teamId,
        riddleId,
        riddleId.startsWith("graffiti-") ? null : answerText,
        fileName
      );

      res.status(201).json({ ok: true, status: "sent" });
    } catch (error) {
      if (savedPath) {
        await fs.promises.unlink(savedPath).catch(() => {});
      }

      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({
          ok: false,
          error: "Ответ на эту загадку уже отправлен"
        });
      }

      console.error("Ошибка сохранения ответа:", error);
      res.status(500).json({ ok: false, error: "Не удалось сохранить ответ" });
    }
  });
});

router.get("/riddles/statuses", requireTeam, (req, res) => {
  try {
    const answers = db.prepare(`
      SELECT riddle_id, reviewed_at
      FROM riddle_answers
      WHERE team_id = ?
    `).all(req.teamId);

    const statuses = {};

    for (const answer of answers) {
      statuses[answer.riddle_id] = answer.reviewed_at ? "checked" : "sent";
    }

    res.json({ ok: true, statuses });
  } catch (error) {
    console.error("Ошибка получения статусов:", error);
    res.status(500).json({ ok: false, error: "Не удалось получить статусы" });
  }
});

router.get("/riddles/:id/answer", requireTeam, (req, res) => {
  if (!isValidRiddleId(req.params.id)) {
    return res.status(404).json({ ok: false, error: "Загадка не найдена" });
  }

  try {
    const answer = db.prepare(`
      SELECT answer_text
      FROM riddle_answers
      WHERE team_id = ? AND riddle_id = ?
    `).get(req.teamId, req.params.id);

    if (!answer) {
      return res.status(404).json({ ok: false, error: "Ответ не найден" });
    }

    res.set("Cache-Control", "private, no-store");
    res.json({ ok: true, text: answer.answer_text });
  } catch (error) {
    console.error("Ошибка получения ответа:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить ответ" });
  }
});

router.get("/riddles/:id/answer/photo", requireTeam, (req, res) => {
  if (!isValidRiddleId(req.params.id)) {
    return res.status(404).json({ ok: false, error: "Загадка не найдена" });
  }

  try {
    const answer = db.prepare(`
      SELECT photo_path
      FROM riddle_answers
      WHERE team_id = ? AND riddle_id = ?
    `).get(req.teamId, req.params.id);

    if (!answer) {
      return res.status(404).json({ ok: false, error: "Ответ не найден" });
    }

    if (!/^[a-f0-9]{48}\.(jpg|png|webp|heic|heif)$/.test(answer.photo_path)) {
      return res.status(500).json({ ok: false, error: "Некорректный файл" });
    }

    const contentTypes = {
      jpg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      heic: "image/heic",
      heif: "image/heif"
    };

    const extension = path.extname(answer.photo_path).slice(1);
    res.set("Content-Type", contentTypes[extension]);

    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");

    res.sendFile(
      path.join(__dirname, "uploads", answer.photo_path),
      (error) => {
        if (error && !res.headersSent) {
          res.status(404).json({ ok: false, error: "Фотография не найдена" });
        }
      }
    );
  } catch (error) {
    console.error("Ошибка получения фотографии:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить фотографию" });
  }
});

function requireReviewer(req, res, next) {
  const session = getSession(req, "reviewer");

  if (!session) {
    return res.status(401).json({
      ok: false,
      error: "Требуется вход проверяющего"
    });
  }

  const reviewer = db.prepare(
    "SELECT id FROM reviewers WHERE id = ?"
  ).get(session.reviewerId);

  if (!reviewer) {
    sessions.delete(session.token);
    setCookie(res, "reviewer_session", "", 0);
    return res.status(401).json({ ok: false, error: "Доступ отозван" });
  }

  req.reviewerId = reviewer.id;
  next();
}

function requireAssignedTeam(req, res, next) {
  const teamId = Number(req.params.teamId);

  if (!Number.isSafeInteger(teamId) || teamId < 1) {
    return res.status(404).json({ ok: false, error: "Команда не найдена" });
  }

  const team = db.prepare(`
    SELECT teams.id, teams.team_name
    FROM teams
    JOIN team_reviewers ON team_reviewers.team_id = teams.id
    WHERE teams.id = ?
      AND team_reviewers.reviewer_id = ?
      AND teams.status = 'verified'
  `).get(teamId, req.reviewerId);

  if (!team) {
    return res.status(404).json({ ok: false, error: "Команда не найдена" });
  }

  req.assignedTeam = team;
  next();
}

router.get(
  "/reviewer/teams/:teamId/answers",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    try {
      const answers = db.prepare(`
        SELECT riddle_id, answer_text, submitted_at, score, reviewed_at
        FROM riddle_answers
        WHERE team_id = ?
        ORDER BY
          CASE
            WHEN riddle_id LIKE 'regular-%' THEN 1
            WHEN riddle_id LIKE 'partner-%' THEN 2
            ELSE 3
          END,
          CAST(substr(riddle_id, instr(riddle_id, '-') + 1) AS INTEGER)
      `).all(req.assignedTeam.id);

      res.set("Cache-Control", "private, no-store");
      res.json({ ok: true, team: req.assignedTeam, answers });
    } catch (error) {
      console.error("Ошибка получения ответов:", error);
      res.status(500).json({ ok: false, error: "Не удалось загрузить ответы" });
    }
  }
);

router.get(
  "/reviewer/teams/:teamId/answers/:riddleId/photo",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    if (!isValidRiddleId(req.params.riddleId)) {
      return res.status(404).json({ ok: false, error: "Загадка не найдена" });
    }

    try {
      const answer = db.prepare(`
        SELECT photo_path
        FROM riddle_answers
        WHERE team_id = ? AND riddle_id = ?
      `).get(req.assignedTeam.id, req.params.riddleId);

      if (!answer) {
        return res.status(404).json({ ok: false, error: "Ответ не найден" });
      }

      if (!/^[a-f0-9]{48}\.(jpg|png|webp|heic|heif)$/.test(answer.photo_path)) {
        return res.status(500).json({ ok: false, error: "Некорректный файл" });
      }

      const contentTypes = {
        jpg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        heic: "image/heic",
        heif: "image/heif"
      };

      const extension = path.extname(answer.photo_path).slice(1);

      res.set("Content-Type", contentTypes[extension]);
      res.set("Cache-Control", "private, no-store");
      res.set("X-Content-Type-Options", "nosniff");

      res.sendFile(
        path.join(__dirname, "uploads", answer.photo_path),
        (error) => {
          if (error && !res.headersSent) {
            res.status(404).json({ ok: false, error: "Фотография не найдена" });
          }
        }
      );
    } catch (error) {
      console.error("Ошибка получения фотографии:", error);
      res.status(500).json({ ok: false, error: "Не удалось загрузить фотографию" });
    }
  }
);

router.put(
  "/reviewer/teams/:teamId/answers/:riddleId/score",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    if (!isValidRiddleId(req.params.riddleId)) {
      return res.status(404).json({ ok: false, error: "Загадка не найдена" });
    }

    const score = req.body?.score;

    if (score !== 0 && score !== 1) {
      return res.status(400).json({ ok: false, error: "Оценка должна быть 0 или 1" });
    }

    try {
      const result = db.prepare(`
        UPDATE riddle_answers
        SET score = ?, reviewed_by = ?, reviewed_at = datetime('now')
        WHERE team_id = ? AND riddle_id = ?
      `).run(score, req.reviewerId, req.assignedTeam.id, req.params.riddleId);

      if (!result.changes) {
        return res.status(404).json({ ok: false, error: "Ответ не найден" });
      }

      res.json({ ok: true, score });
    } catch (error) {
      console.error("Ошибка сохранения оценки:", error);
      res.status(500).json({ ok: false, error: "Не удалось сохранить оценку" });
    }
  }
);

const BEREAL_DURATION = 5 * 60 * 1000;
const BEREAL_COUNT = 5;

const startNextBereal = db.transaction((reviewerId, referencePhotoPath) => {
  const now = Date.now();

  const active = db.prepare(`
    SELECT id FROM bereal_events
    WHERE ends_at > ?
    LIMIT 1
  `).get(now);

  if (active) {
    return { error: "Сейчас уже идёт Бирил" };
  }

  const latest = db.prepare(`
    SELECT id FROM bereal_events
    ORDER BY id DESC
    LIMIT 1
  `).get();

  const nextId = (latest?.id ?? 0) + 1;

  if (nextId > BEREAL_COUNT) {
    return { error: "Все пять Бирилов уже запущены" };
  }

  const endsAt = now + BEREAL_DURATION;

  db.prepare(`
  INSERT INTO bereal_events (
    id, started_at, ends_at, started_by, reference_photo_path
  )
  VALUES (?, ?, ?, ?, ?)
  `).run(nextId, now, endsAt, reviewerId, referencePhotoPath);

  return { id: nextId, startedAt: now, endsAt };
});

router.get("/reviewer/bereal", requireReviewer, (req, res) => {
  try {
    const events = db.prepare(`
      SELECT id, started_at, ends_at
      FROM bereal_events
      ORDER BY id
    `).all();

    res.set("Cache-Control", "private, no-store");
    res.json({ ok: true, events, serverTime: Date.now() });
  } catch (error) {
    console.error("Ошибка получения Бирилов:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить Бирилы" });
  }
});

router.post("/reviewer/bereal/start", requireReviewer, (req, res) => {
  answerUpload(req, res, async (uploadError) => {
    if (uploadError) {
      return res.status(400).json({
        ok: false,
        error: uploadError.code === "LIMIT_FILE_SIZE"
          ? "Размер фотографии не должен превышать 15 МиБ"
          : "Не удалось принять фотографию"
      });
    }

    if (!req.file) {
      return res.status(400).json({
        ok: false,
        error: "Выберите эталонную фотографию"
      });
    }

    let savedPath = null;

    try {
      const { fileTypeFromBuffer } = await import("file-type");
      const fileType = await fileTypeFromBuffer(req.file.buffer);
      const extension = fileType && allowedPhotoTypes.get(fileType.mime);

      if (!extension) {
        return res.status(400).json({
          ok: false,
          error: "Разрешены фотографии JPEG, PNG, WebP и HEIC/HEIF"
        });
      }

      const uploadDir = path.join(__dirname, "uploads");
      await fs.promises.mkdir(uploadDir, { recursive: true });

      const fileName = `${crypto.randomBytes(24).toString("hex")}.${extension}`;
      const filePath = path.join(uploadDir, fileName);

      await fs.promises.writeFile(filePath, req.file.buffer, { flag: "wx" });
      savedPath = filePath;

      const result = startNextBereal.immediate(req.reviewerId, fileName);

      if (result.error) {
        await fs.promises.unlink(savedPath).catch(() => {});
        savedPath = null;

        return res.status(409).json({ ok: false, error: result.error });
      }

      res.status(201).json({ ok: true, event: result });
    } catch (error) {
      if (savedPath) {
        await fs.promises.unlink(savedPath).catch(() => {});
      }

      console.error("Ошибка запуска Бирила:", error);
      res.status(500).json({ ok: false, error: "Не удалось запустить Бирил" });
    }
  });
});

router.post("/bereal/:id/answer", requireTeam, (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > BEREAL_COUNT) {
    return res.status(404).json({ ok: false, error: "Бирил не найден" });
  }

  answerUpload(req, res, async (uploadError) => {
    if (uploadError) {
      if (uploadError.code === "LIMIT_FILE_SIZE") {
        return res.status(400).json({
          ok: false,
          error: "Размер фотографии не должен превышать 15 МиБ"
        });
      }

      return res.status(400).json({
        ok: false,
        error: "Не удалось принять фотографию"
      });
    }

    if (!req.file) {
      return res.status(400).json({ ok: false, error: "Выберите фотографию" });
    }

    let savedPath = null;

    try {
      const { fileTypeFromBuffer } = await import("file-type");
      const fileType = await fileTypeFromBuffer(req.file.buffer);
      const extension = fileType && allowedPhotoTypes.get(fileType.mime);

      if (!extension) {
        return res.status(400).json({
          ok: false,
          error: "Разрешены фотографии JPEG, PNG, WebP и HEIC/HEIF"
        });
      }

      const uploadDir = path.join(__dirname, "uploads");
      await fs.promises.mkdir(uploadDir, { recursive: true });

      const fileName = `${crypto.randomBytes(24).toString("hex")}.${extension}`;
      const filePath = path.join(uploadDir, fileName);

      await fs.promises.writeFile(filePath, req.file.buffer, { flag: "wx" });
      savedPath = filePath;

      const now = Date.now();

      const result = db.prepare(`
        INSERT INTO bereal_answers (event_id, team_id, photo_path, submitted_at)
        SELECT id, ?, ?, ?
        FROM bereal_events
        WHERE id = ? AND started_at <= ? AND ends_at > ?
      `).run(req.teamId, fileName, now, eventId, now, now);

      if (!result.changes) {
        await fs.promises.unlink(savedPath).catch(() => {});
        savedPath = null;

        return res.status(409).json({
          ok: false,
          error: "Бирил не активен или время отправки закончилось"
        });
      }

      res.status(201).json({ ok: true, status: "sent" });
    } catch (error) {
      if (savedPath) {
        await fs.promises.unlink(savedPath).catch(() => {});
      }

      if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
        return res.status(409).json({
          ok: false,
          error: "Команда уже отправила ответ на этот Бирил"
        });
      }

      console.error("Ошибка сохранения Бирила:", error);
      res.status(500).json({ ok: false, error: "Не удалось сохранить ответ" });
    }
  });
});

function sendBerealReference(req, res) {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > BEREAL_COUNT) {
    return res.status(404).json({ ok: false, error: "Бирил не найден" });
  }

  try {
    const event = db.prepare(`
      SELECT reference_photo_path
      FROM bereal_events
      WHERE id = ?
    `).get(eventId);

    if (!event || !event.reference_photo_path) {
      return res.status(404).json({ ok: false, error: "Эталон не найден" });
    }

    const fileName = event.reference_photo_path;

    if (!/^[a-f0-9]{48}\.(jpg|png|webp|heic|heif)$/.test(fileName)) {
      return res.status(500).json({ ok: false, error: "Некорректный файл" });
    }

    const contentTypes = {
      jpg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      heic: "image/heic",
      heif: "image/heif"
    };

    const extension = path.extname(fileName).slice(1);

    res.set("Content-Type", contentTypes[extension]);
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");

    res.sendFile(path.join(__dirname, "uploads", fileName), (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ ok: false, error: "Фотография не найдена" });
      }
    });
  } catch (error) {
    console.error("Ошибка получения эталона:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить эталон" });
  }
}

router.get("/bereal/:id/reference", requireTeam, sendBerealReference);

router.get(
  "/reviewer/bereal/:id/reference",
  requireReviewer,
  sendBerealReference
);

router.get(
  "/reviewer/teams/:teamId/bereal-answers",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    try {
      const answers = db.prepare(`
        SELECT event_id, score, reviewed_at
        FROM bereal_answers
        WHERE team_id = ?
        ORDER BY event_id
      `).all(req.assignedTeam.id);

      res.set("Cache-Control", "private, no-store");
      res.json({ ok: true, answers });
    } catch (error) {
      console.error("Ошибка получения ответов на Бирил:", error);
      res.status(500).json({ ok: false, error: "Не удалось загрузить ответы" });
    }
  }
);

router.get(
  "/reviewer/teams/:teamId/bereal-answers/:eventId/photo",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    const eventId = Number(req.params.eventId);

    if (!Number.isInteger(eventId) || eventId < 1 || eventId > BEREAL_COUNT) {
      return res.status(404).json({ ok: false, error: "Бирил не найден" });
    }

    try {
      const answer = db.prepare(`
        SELECT photo_path
        FROM bereal_answers
        WHERE team_id = ? AND event_id = ?
      `).get(req.assignedTeam.id, eventId);

      if (!answer) {
        return res.status(404).json({ ok: false, error: "Ответ не найден" });
      }

      const fileName = answer.photo_path;

      if (!/^[a-f0-9]{48}\.(jpg|png|webp|heic|heif)$/.test(fileName)) {
        return res.status(500).json({ ok: false, error: "Некорректный файл" });
      }

      const contentTypes = {
        jpg: "image/jpeg",
        png: "image/png",
        webp: "image/webp",
        heic: "image/heic",
        heif: "image/heif"
      };

      const extension = path.extname(fileName).slice(1);

      res.set("Content-Type", contentTypes[extension]);
      res.set("Cache-Control", "private, no-store");
      res.set("X-Content-Type-Options", "nosniff");

      res.sendFile(path.join(__dirname, "uploads", fileName), (error) => {
        if (error && !res.headersSent) {
          res.status(404).json({ ok: false, error: "Фотография не найдена" });
        }
      });
    } catch (error) {
      console.error("Ошибка получения фото Бирила:", error);
      res.status(500).json({ ok: false, error: "Не удалось загрузить фотографию" });
    }
  }
);

router.put(
  "/reviewer/teams/:teamId/bereal-answers/:eventId/score",
  requireReviewer,
  requireAssignedTeam,
  (req, res) => {
    const eventId = Number(req.params.eventId);
    const score = req.body?.score;

    if (!Number.isInteger(eventId) || eventId < 1 || eventId > BEREAL_COUNT) {
      return res.status(404).json({ ok: false, error: "Бирил не найден" });
    }

    if (score !== 0 && score !== 1) {
      return res.status(400).json({ ok: false, error: "Оценка должна быть 0 или 1" });
    }

    try {
      const result = db.prepare(`
        UPDATE bereal_answers
        SET score = ?, reviewed_by = ?, reviewed_at = ?
        WHERE team_id = ? AND event_id = ?
      `).run(score, req.reviewerId, Date.now(), req.assignedTeam.id, eventId);

      if (!result.changes) {
        return res.status(404).json({ ok: false, error: "Ответ не найден" });
      }

      res.json({ ok: true, score });
    } catch (error) {
      console.error("Ошибка сохранения оценки Бирила:", error);
      res.status(500).json({ ok: false, error: "Не удалось сохранить оценку" });
    }
  }
);

router.get("/bereal/current", requireTeam, (req, res) => {
  try {
    const now = Date.now();

    const event = db.prepare(`
      SELECT id, started_at, ends_at
      FROM bereal_events
      ORDER BY id DESC
      LIMIT 1
    `).get();

    res.set("Cache-Control", "private, no-store");

    if (!event) {
      return res.json({ ok: true, event: null, serverTime: now });
    }

    const answer = db.prepare(`
      SELECT reviewed_at
      FROM bereal_answers
      WHERE event_id = ? AND team_id = ?
    `).get(event.id, req.teamId);

    res.json({
      ok: true,
      serverTime: now,
      event: {
        id: event.id,
        startedAt: event.started_at,
        endsAt: event.ends_at,
        active: event.ends_at > now,
        status: !answer
          ? "not-sent"
          : answer.reviewed_at === null
            ? "sent"
            : "checked"
      }
    });
  } catch (error) {
    console.error("Ошибка получения Бирила:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить Бирил" });
  }
});

router.get("/bereal/:id/answer/photo", requireTeam, (req, res) => {
  const eventId = Number(req.params.id);

  if (!Number.isInteger(eventId) || eventId < 1 || eventId > BEREAL_COUNT) {
    return res.status(404).json({ ok: false, error: "Бирил не найден" });
  }

  try {
    const answer = db.prepare(`
      SELECT photo_path
      FROM bereal_answers
      WHERE event_id = ? AND team_id = ?
    `).get(eventId, req.teamId);

    if (!answer) {
      return res.status(404).json({ ok: false, error: "Ответ не найден" });
    }

    const fileName = answer.photo_path;

    if (!/^[a-f0-9]{48}\.(jpg|png|webp|heic|heif)$/.test(fileName)) {
      return res.status(500).json({ ok: false, error: "Некорректный файл" });
    }

    const contentTypes = {
      jpg: "image/jpeg",
      png: "image/png",
      webp: "image/webp",
      heic: "image/heic",
      heif: "image/heif"
    };

    const extension = path.extname(fileName).slice(1);

    res.set("Content-Type", contentTypes[extension]);
    res.set("Cache-Control", "private, no-store");
    res.set("X-Content-Type-Options", "nosniff");

    res.sendFile(path.join(__dirname, "uploads", fileName), (error) => {
      if (error && !res.headersSent) {
        res.status(404).json({ ok: false, error: "Фотография не найдена" });
      }
    });
  } catch (error) {
    console.error("Ошибка получения фото Бирила:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить фотографию" });
  }
});

function sendResults(req, res) {
  try {
    const teams = db.prepare(`
      SELECT id, team_name
      FROM teams
      WHERE status = 'verified'
      ORDER BY team_name, id
    `).all();

    const riddleAnswers = db.prepare(`
      SELECT riddle_answers.team_id, riddle_answers.riddle_id, riddle_answers.score
      FROM riddle_answers
      JOIN teams ON teams.id = riddle_answers.team_id
      WHERE teams.status = 'verified'
    `).all();

    const berealAnswers = db.prepare(`
      SELECT bereal_answers.team_id, bereal_answers.event_id, bereal_answers.score
      FROM bereal_answers
      JOIN teams ON teams.id = bereal_answers.team_id
      WHERE teams.status = 'verified'
    `).all();

    const results = teams.map((team) => ({
      id: team.id,
      name: team.team_name,
      total: 0,
      answers: {}
    }));

    const byId = new Map(results.map((team) => [team.id, team]));

    for (const answer of riddleAnswers) {
      const team = byId.get(answer.team_id);
      if (!team) continue;

      team.answers[answer.riddle_id] = answer.score;

      if (answer.score !== null) {
        team.total += answer.score;
      }
    }

    for (const answer of berealAnswers) {
      const team = byId.get(answer.team_id);
      if (!team) continue;

      team.answers[`bereal-${answer.event_id}`] = answer.score;

      if (answer.score !== null) {
        team.total += answer.score;
      }
    }
    results.sort((a, b) => b.total - a.total || a.name.localeCompare(b.name, "ru"));

    res.set("Cache-Control", "private, no-store");
    res.json({ ok: true, results });
  } catch (error) {
    console.error("Ошибка получения результатов:", error);
    res.status(500).json({ ok: false, error: "Не удалось загрузить результаты" });
  }
}

router.get("/admin/results", requireAdmin, sendResults);
router.get("/reviewer/results", requireReviewer, sendResults);

router.get("/stats", requireAdmin, (req, res) => {
  try {
    const row = db.prepare(`
      SELECT COUNT(*) AS total,
             SUM(CASE WHEN status = 'verified' THEN 1 ELSE 0 END) AS verified
      FROM teams
    `).get();

    const total = row.total || 0;
    const verified = row.verified || 0;

    res.json({ ok: true, total, verified, pending: total - verified });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, error: "Ошибка сервера" });
  }
});

router.use((req, res) => res.status(404).json({ ok: false, error: "Не найдено" }));

module.exports = router;
