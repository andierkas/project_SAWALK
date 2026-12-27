const express = require("express");
const path = require("path");
const fs = require("fs");

const registrationApi = require("./registration/api");

const app = express();
const PORT = process.env.PORT || 3000;

const ROOT = __dirname;
const TP = path.join(ROOT, "team_profile");
const TP_DIST = path.join(TP, "dist");
const TP_PUBLIC = path.join(TP, "public");
const REG_PUBLIC = path.join(ROOT, "registration", "public");

app.use(express.json({ limit: "64kb" }));

// 1) Общее API
app.use("/api", registrationApi);

// 2) Разделы проекта
app.use("/registration", express.static(REG_PUBLIC));

app.use(
  "/vendor/heic-to",
  express.static(path.join(ROOT, "registration", "node_modules", "heic-to", "dist"))
);

app.get(
  ["/admin.html", "/reviewer.html", "/reviewer.js", "/results.js"],
  (req, res) => res.sendFile(path.join(REG_PUBLIC, path.basename(req.path)))
);
app.use("/riddles", express.static(path.join(ROOT, "riddles")));
app.use("/gallery", express.static(path.join(ROOT, "gallery")));

// 3) Общие стили доступны и по /style.css, и по /registration/style.css
const CSS_CANDIDATES = [path.join(REG_PUBLIC, "style.css")];

app.get("/style.css", (req, res, next) => {
  const file = CSS_CANDIDATES.find((p) => fs.existsSync(p));
  if (!file) return next();
  res.type("text/css");
  res.sendFile(file);
});

// 4) Приложение команды (React + Vite)
// Форма авторизации — роут /login в team_profile (см. src/main.tsx,
// src/pages/LoginPage.tsx): его отдаёт обработчик /login ниже, а после
// входа член команды попадает на /profile. Старые адреса входа ведём
// сюда явным редиректом (до express.static, иначе он перехватит запрос).
app.get(
  [
    "/team_profile",
    "/team_profile/",
    "/team_profile/index.html",
    "/team_profile/login",
    "/team_profile/login.html"
  ],
  (req, res) => res.redirect(302, "/login")
);
app.get(
  ["/team_profile/profile", "/team_profile/profile.html"],
  (req, res) => res.redirect(302, "/profile")
);

app.use("/team_profile", express.static(TP_DIST));
app.use("/team_profile", express.static(TP_PUBLIC));
app.use("/assets", express.static(path.join(TP_DIST, "assets")));

app.use("/images", express.static(path.join(TP_DIST, "images")));

app.get(["/quest", "/quest/*", "/login", "/profile"], (req, res, next) => {
  const built = path.join(TP_DIST, "index.html");
  if (fs.existsSync(built)) return res.sendFile(built);
  next();
});

app.get("/team_profile/*", (req, res, next) => {
  if (path.extname(req.path)) return next();
  const built = path.join(TP_DIST, "index.html");
  if (fs.existsSync(built)) return res.sendFile(built);
  next();
});

// 5) Логотип
const LOGO_CANDIDATES = [
  path.join(TP_PUBLIC, "savok-logo.png"),
  path.join(TP_DIST, "savok-logo.png")
];

app.get("/savok-logo.png", (req, res, next) => {
  const file = LOGO_CANDIDATES.find((p) => fs.existsSync(p));
  if (!file) return next();
  res.sendFile(file);
});

// 6) Главная
app.get("/", (req, res) => {
  res.sendFile(path.join(ROOT, "hub.html"));
});

// Файлы из корня репозитория, доступные по прямому адресу (кроме главной "/")
const ROOT_FILES = new Set(["hub.html"]);

const IMAGE_RE = /\.(png|jpe?g|svg|webp|gif|ico|avif)$/i;

app.get("/:file", (req, res, next) => {
  const file = req.params.file;
  if (!ROOT_FILES.has(file) && !IMAGE_RE.test(file)) return next();

  res.sendFile(path.join(ROOT, file), (error) => {
    if (error) next();
  });
});

app.use((req, res) => {
  res.status(404).send("Страница не найдена. Вернись на главную: /");
});

app.listen(PORT, () => {
  console.log(`САВОК запущен: http://localhost:${PORT}`);
});