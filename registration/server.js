const express = require("express");
const path = require("path");
const Database = require("better-sqlite3");

const app = express();
const PORT = 3000;

const db = new Database(path.join(__dirname, "teams.db"));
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
        group_6 TEXT
    )
`);

app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

const requiredFields = [
    "team_name",
    "player_1",
    "group_1",
    "tg_cap",
    "vk_cap",
    "player_2",
    "group_2",
    "player_3",
    "group_3",
    "player_4",
    "group_4"
];

app.post("/api/teams", (req, res) => {
    try {
        const body = req.body || {};

        const missing = requiredFields.filter(field => {
            const value = String(body[field] || "").trim();
            return value === "";
        });

        if (missing.length > 0) {
            return res.status(400).json({
                ok: false,
                error: `Не заполнены обязательные поля: ${missing.join(", ")}`
            });
        }

        const team = {
            team_name: String(body.team_name || "").trim(),
            player_1: String(body.player_1 || "").trim(),
            group_1: String(body.group_1 || "").trim(),
            tg_cap: String(body.tg_cap || "").trim(),
            vk_cap: String(body.vk_cap || "").trim(),

            player_2: String(body.player_2 || "").trim(),
            group_2: String(body.group_2 || "").trim(),

            player_3: String(body.player_3 || "").trim(),
            group_3: String(body.group_3 || "").trim(),

            player_4: String(body.player_4 || "").trim(),
            group_4: String(body.group_4 || "").trim(),

            player_5: body.player_5 ? String(body.player_5).trim() : null,
            group_5: body.group_5 ? String(body.group_5).trim() : null,

            player_6: body.player_6 ? String(body.player_6).trim() : null,
            group_6: body.group_6 ? String(body.group_6).trim() : null
        };

        const stmt = db.prepare(`
            INSERT INTO teams (
                team_name,
                player_1, group_1, tg_cap, vk_cap,
                player_2, group_2,
                player_3, group_3,
                player_4, group_4,
                player_5, group_5,
                player_6, group_6
            ) VALUES (
                @team_name,
                @player_1, @group_1, @tg_cap, @vk_cap,
                @player_2, @group_2,
                @player_3, @group_3,
                @player_4, @group_4,
                @player_5, @group_5,
                @player_6, @group_6
            )
        `);

        stmt.run(team);

        res.json({ ok: true, message: "Заявка сохранена" });

    } catch (error) {
        console.error(error);
        res.status(500).json({ ok: false, error: "Ошибка сервера" });
    }
});

app.get("/api/teams", (req, res) => {
    try {
        const teams = db.prepare(`
            SELECT *
            FROM teams
            ORDER BY id DESC
        `).all();

        res.json(teams);

    } catch (error) {
        console.error(error);
        res.status(500).json({ ok: false, error: "Ошибка сервера" });
    }
});

app.listen(PORT, () => {
    console.log(`Сервер запущен: http://localhost:${PORT}`);
});