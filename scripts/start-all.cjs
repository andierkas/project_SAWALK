"use strict";
/**
 * Запуск всего проекта одной командой (`npm start` из корня):
 *   1. ставит зависимости всех частей проекта, если их ещё нет
 *      (корень, registration, riddles/react-app, team_profile);
 *   2. создаёт registration/config.js, если его нет (файл в .gitignore,
 *      без него registration/api.js не стартует);
 *   3. собирает team_profile (dist нужен серверу для /login, /profile, /quest);
 *   4. запускает общий сервер server.js.
 *
 * Флаги:
 *   --setup-only   только шаги 1–3, сервер не запускать (npm run setup)
 *   --no-build     не пересобирать team_profile (npm run server — ещё проще)
 */

const { spawn, spawnSync } = require("child_process");
const fs = require("fs");
const path = require("path");

const ROOT = path.join(__dirname, "..");
const REGISTRATION_DIR = path.join(ROOT, "registration");
const TEAM_PROFILE_DIR = path.join(ROOT, "team_profile");

// "" — корневой пакет, остальные — сабпроекты со своими зависимостями
const PACKAGES = ["", "registration", "riddles/react-app", "team_profile"];

const SETUP_ONLY = process.argv.includes("--setup-only");
const NO_BUILD = process.argv.includes("--no-build");
const IS_WIN = process.platform === "win32";
const NPM = IS_WIN ? "npm.cmd" : "npm";

function log(message) {
  console.log(`\n==> ${message}`);
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    stdio: "inherit",
    shell: IS_WIN
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Команда не выполнилась (${command} ${args.join(" ")}): код ${result.status}`);
  }
}

function ensureDependencies() {
  for (const rel of PACKAGES) {
    const dir = rel ? path.join(ROOT, rel) : ROOT;
    const label = rel || ". (корень)";
    if (fs.existsSync(path.join(dir, "node_modules"))) {
      console.log(`Зависимости уже стоят, пропускаю: ${label}`);
      continue;
    }
    log(`Ставлю зависимости: ${label}`);
    // Есть lockfile — воспроизводимая установка; нет — обычная.
    const args = fs.existsSync(path.join(dir, "package-lock.json")) ? ["ci"] : ["install"];
    run(NPM, args, dir);
  }
}

function ensureConfig() {
  const configPath = path.join(REGISTRATION_DIR, "config.js");
  if (fs.existsSync(configPath)) {
    console.log("registration/config.js уже есть, не трогаю");
    return;
  }

  const login = process.env.ADMIN_LOGIN || "admin";
  const password = process.env.ADMIN_PASSWORD || "admin";
  const sessionTtlHours = Number(process.env.SESSION_TTL_HOURS) || 12;

  const content = [
    "// Создано автоматически scripts/start-all.cjs — поменяйте пароль администратора!",
    "// Логин/пароль можно задать через ADMIN_LOGIN / ADMIN_PASSWORD при запуске.",
    "module.exports = {",
    `  adminLogin: ${JSON.stringify(login)},`,
    `  adminPassword: ${JSON.stringify(password)},`,
    `  sessionTtlHours: ${sessionTtlHours}`,
    "};",
    ""
  ].join("\n");

  fs.writeFileSync(configPath, content);
  console.log(`Создал registration/config.js (админ: ${login})`);
  if (!process.env.ADMIN_PASSWORD) {
    console.warn(
      "ВНИМАНИЕ: пароль администратора по умолчанию \"admin\" — " +
        "смените его в registration/config.js перед публикацией сервера в интернет."
    );
  }
}

function buildTeamProfile() {
  log("Собираю team_profile (нужен для /login, /profile, /quest)");
  run(NPM, ["run", "build"], TEAM_PROFILE_DIR);
}

function prepareDemoAccounts() {
  const accounts = require(path.join(REGISTRATION_DIR, "demo-accounts.cjs"));
  const Database = require(path.join(REGISTRATION_DIR, "node_modules", "better-sqlite3"));
  const crypto = require("crypto");

  if (
    !accounts.admin?.login ||
    !accounts.admin?.password ||
    !Array.isArray(accounts.reviewers) ||
    accounts.reviewers.length !== 2
  ) {
    throw new Error("Проверь registration/demo-accounts.cjs");
  }

  const logins = accounts.reviewers.map((reviewer) => reviewer.login);
  if (
    new Set(logins).size !== 2 ||
    accounts.reviewers.some((reviewer) =>
      !/^[a-z0-9_-]{3,40}$/.test(reviewer.login) ||
      typeof reviewer.password !== "string" ||
      reviewer.password.length < 12
    )
  ) {
    throw new Error("Проверь логины и пароли демо-проверяющих");
  }

  const dbPath = process.env.DB_PATH
    ? path.resolve(REGISTRATION_DIR, process.env.DB_PATH)
    : path.join(REGISTRATION_DIR, "teams.db");
  const db = new Database(dbPath);

  try {
    db.exec(fs.readFileSync(path.join(REGISTRATION_DIR, "reviewer-schema.sql"), "utf8"));
    const find = db.prepare("SELECT password_hash FROM reviewers WHERE login = ?");
    const save = db.prepare(`
      INSERT INTO reviewers (login, password_hash) VALUES (?, ?)
      ON CONFLICT(login) DO UPDATE SET password_hash = excluded.password_hash
    `);

    db.transaction(() => {
      for (const reviewer of accounts.reviewers) {
        const existing = find.get(reviewer.login);
        let matches = false;

        if (existing) {
          const [salt, hash] = existing.password_hash.split(":");
          if (salt && hash) {
            const expected = Buffer.from(hash, "hex");
            const actual = crypto.scryptSync(reviewer.password, salt, 64);
            matches = expected.length === actual.length &&
              crypto.timingSafeEqual(expected, actual);
          }
        }

        if (!matches) {
          const salt = crypto.randomBytes(16).toString("hex");
          const hash = crypto.scryptSync(reviewer.password, salt, 64).toString("hex");
          save.run(reviewer.login, `${salt}:${hash}`);
        }
      }
    })();
  } finally {
    db.close();
  }

  return accounts;
}

function startServer() {
  const port = process.env.PORT || 3000;
  const demo = prepareDemoAccounts();
  log(`Запускаю сервер на http://localhost:${port} (Ctrl+C — остановить)`);

  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    stdio: "inherit",
    env: {
      ...process.env,
      SAWALK_DEMO_ADMIN_LOGIN: demo.admin.login,
      SAWALK_DEMO_ADMIN_PASSWORD: demo.admin.password
    }
  });

  child.on("error", (error) => {
    console.error("Не удалось запустить сервер:", error);
    process.exit(1);
  });
  child.on("exit", (code, signal) => {
    process.exit(signal ? 1 : code ?? 1);
  });

  for (const signal of ["SIGINT", "SIGTERM"]) {
    process.on(signal, () => child.kill(signal));
  }
}

try {
  ensureDependencies();
  ensureConfig();
  if (!NO_BUILD) buildTeamProfile();

  if (SETUP_ONLY) {
    log("Подготовка завершена. Сервер запускается командой: npm start");
  } else {
    startServer();
  }
} catch (error) {
  console.error(`\nЗапуск не удался: ${error.message}`);
  console.error("Сервер не запущен. Исправьте ошибку выше и повторите: npm start");
  process.exit(1);
}
