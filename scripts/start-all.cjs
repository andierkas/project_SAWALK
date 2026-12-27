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

function startServer() {
  const port = process.env.PORT || 3000;
  log(`Запускаю сервер на http://localhost:${port} (Ctrl+C — остановить)`);

  const child = spawn(process.execPath, ["server.js"], {
    cwd: ROOT,
    stdio: "inherit",
    env: process.env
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
