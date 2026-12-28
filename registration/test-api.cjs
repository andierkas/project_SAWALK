const assert = require("node:assert/strict");
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const { fork } = require("node:child_process");

if (process.env.SAWALK_TEST_CHILD === "1") {
    const tempDir = process.env.SAWALK_TEST_DIR;
    const express = require("express");
    const Database = require("better-sqlite3");
    const router = require(path.join(tempDir, "api.js"));
    const db = new Database(path.join(tempDir, "test.db"));

    const password = "local-test-password";
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = crypto.scryptSync(password, salt, 64).toString("hex");
    const passwordHash = `${salt}:${hash}`;

    const addTeam = db.prepare(`
        INSERT INTO teams (
            id, team_name, player_1, group_1, tg_cap, vk_cap,
            player_2, group_2, player_3, group_3, player_4, group_4,
            status, login, password_hash
        ) VALUES (?, ?, 'A', 'A', 'A', 'A', 'B', 'B', 'C', 'C', 'D', 'D',
                  'verified', ?, ?)
    `);

    addTeam.run(1, "Команда 1", "team-one", passwordHash);
    addTeam.run(2, "Команда 2", "team-two", passwordHash);

    db.prepare(
        "INSERT INTO reviewers (id, login, password_hash) VALUES (1, ?, ?)"
    ).run("reviewer-one", passwordHash);

    db.prepare(
        "INSERT INTO team_reviewers (team_id, reviewer_id) VALUES (1, 1)"
    ).run();

    db.close();

    const app = express();
    app.use(express.json());
    app.use("/api", router);

    const server = app.listen(0, "127.0.0.1", () => {
        process.send({ port: server.address().port });
    });

    process.on("message", (message) => {
        if (message === "stop") {
            server.close(() => process.exit(0));
        }
    });
} else {
    const { test } = require("node:test");

    test("API ответов и права проверяющего", async () => {
        const tempDir = fs.mkdtempSync(path.join(__dirname, "api-test-tmp-"));
        let child;

        try {
            for (const name of [
                "api.js",
                "answer-schema.sql",
                "reviewer-schema.sql",
                "bereal-schema.sql"
            ]) {
                fs.copyFileSync(path.join(__dirname, name), path.join(tempDir, name));
            }

            fs.writeFileSync(
                path.join(tempDir, "config.js"),
                'module.exports = { adminLogin: "test", adminPassword: "test", sessionTtlHours: 1 };\n'
            );

            child = fork(__filename, [], {
                env: {
                    ...process.env,
                    SAWALK_TEST_CHILD: "1",
                    SAWALK_TEST_DIR: tempDir,
                    DB_PATH: path.join(tempDir, "test.db")
                },
                stdio: ["ignore", "inherit", "inherit", "ipc"]
            });

            const port = await new Promise((resolve, reject) => {
                child.once("message", (message) => resolve(message.port));
                child.once("error", reject);
                child.once("exit", (code) => {
                    reject(new Error(`Тестовый сервер завершился: ${code}`));
                });
            });

            const base = `http://127.0.0.1:${port}`;

            async function login(endpoint, loginName) {
                const response = await fetch(`${base}/api/${endpoint}`, {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({
                        login: loginName,
                        password: "local-test-password"
                    })
                });

                assert.equal(response.status, 200);
                const cookie = response.headers.get("set-cookie");
                assert.ok(cookie);
                return cookie.split(";")[0];
            }

            const teamCookie = await login("login", "team-one");
            const reviewerCookie = await login("reviewer/login", "reviewer-one");

            const secondTeamCookie = await login("login", "team-two");

            const png = Buffer.from(
                "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
                "base64"
            );

            async function sendAnswer(cookie = teamCookie) {
                const form = new FormData();
                form.set("text", "Тестовый ответ");
                form.set("photo", new Blob([png], { type: "image/png" }), "test.png");

                return fetch(`${base}/api/riddles/regular-1/answer`, {
                    method: "POST",
                    headers: { Cookie: cookie },
                    body: form
                });
            }

            assert.equal((await sendAnswer()).status, 201);
            assert.equal((await sendAnswer()).status, 409);

            const uploads = fs.readdirSync(path.join(tempDir, "uploads"));
            assert.equal(uploads.length, 1);

            assert.equal((await sendAnswer(secondTeamCookie)).status, 201);
            assert.equal(fs.readdirSync(path.join(tempDir, "uploads")).length, 2);

            const own = await fetch(`${base}/api/reviewer/teams/1/answers`, {
                headers: { Cookie: reviewerCookie }
            });
            assert.equal(own.status, 200);
            const ownData = await own.json();
            assert.equal(ownData.answers.length, 1);

            const foreign = await fetch(`${base}/api/reviewer/teams/2/answers`, {
                headers: { Cookie: reviewerCookie }
            });
            assert.equal(foreign.status, 404);

            const foreignScore = await fetch(
                `${base}/api/reviewer/teams/2/answers/regular-1/score`,
                {
                    method: "PUT",
                    headers: {
                        Cookie: reviewerCookie,
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({ score: 1 })
                }
            );
            assert.equal(foreignScore.status, 404);
            function photoForm() {
                const form = new FormData();
                form.set("photo", new Blob([png], { type: "image/png" }), "test.png");
                return form;
            }

            function startBereal() {
                return fetch(`${base}/api/reviewer/bereal/start`, {
                    method: "POST",
                    headers: { Cookie: reviewerCookie },
                    body: photoForm()
                });
            }

            function sendBereal(cookie, eventId) {
                return fetch(`${base}/api/bereal/${eventId}/answer`, {
                    method: "POST",
                    headers: { Cookie: cookie },
                    body: photoForm()
                });
            }

            const starts = await Promise.all([startBereal(), startBereal()]);
            assert.deepEqual(starts.map((response) => response.status).sort(), [201, 409]);

            const started = starts.find((response) => response.status === 201);
            const event = (await started.json()).event;
            assert.equal(event.id, 1);
            assert.equal(fs.readdirSync(path.join(tempDir, "uploads")).length, 3);

            assert.equal((await sendBereal(teamCookie, event.id)).status, 201);

            const repeat = await sendBereal(teamCookie, event.id);
            assert.equal(repeat.status, 409);
            assert.match((await repeat.json()).error, /уже отправила/);
            assert.equal(fs.readdirSync(path.join(tempDir, "uploads")).length, 4);

            const Database = require("better-sqlite3");
            const testDb = new Database(path.join(tempDir, "test.db"));

            try {
                const now = Date.now();
                testDb.prepare(
                    "UPDATE bereal_events SET started_at = ?, ends_at = ? WHERE id = ?"
                ).run(now - 2000, now - 1000, event.id);
            } finally {
                testDb.close();
            }

            const expired = await sendBereal(secondTeamCookie, event.id);
            assert.equal(expired.status, 409);
            assert.match((await expired.json()).error, /время отправки закончилось/);
            assert.equal(fs.readdirSync(path.join(tempDir, "uploads")).length, 4);
        } finally {
            if (child && child.exitCode === null) {
                await new Promise((resolve) => {
                    child.once("exit", resolve);
                    child.send("stop");
                });
            }
            fs.rmSync(tempDir, { recursive: true, force: true });
        }
    });
}