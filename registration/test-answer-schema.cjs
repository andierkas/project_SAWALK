const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const db = new Database(":memory:");
db.pragma("foreign_keys = ON");

try {
    db.exec(`
        CREATE TABLE teams (id INTEGER PRIMARY KEY);
        CREATE TABLE reviewers (id INTEGER PRIMARY KEY);
    `);

    const schema = fs.readFileSync(
        path.join(__dirname, "answer-schema.sql"),
        "utf8"
    );

    db.exec(schema);
    db.exec(schema);

    db.prepare("INSERT INTO teams (id) VALUES (1)").run();
    db.prepare("INSERT INTO reviewers (id) VALUES (1)").run();

    const addAnswer = db.prepare(`
        INSERT INTO riddle_answers (team_id, riddle_id, answer_text, photo_path)
        VALUES (?, ?, ?, ?)
    `);

    addAnswer.run(1, "regular-1", "Тестовый ответ", "test/photo.jpg");

    assert.throws(() => {
        addAnswer.run(1, "regular-1", "Другой ответ", "test/other.jpg");
    });

    assert.throws(() => {
        addAnswer.run(999, "regular-2", "Ответ", "test/photo.jpg");
    });

    assert.throws(() => {
        db.prepare("UPDATE riddle_answers SET score = 2 WHERE id = 1").run();
    });

    db.prepare(`
        UPDATE riddle_answers
        SET score = 1, reviewed_by = 1, reviewed_at = datetime('now')
        WHERE id = 1
    `).run();

    const answer = db.prepare(
        "SELECT score, reviewed_by FROM riddle_answers WHERE id = 1"
    ).get();

    assert.equal(answer.score, 1);
    assert.equal(answer.reviewed_by, 1);

    assert.throws(() => {
        db.prepare("DELETE FROM teams WHERE id = 1").run();
    });

    console.log("Проверка схемы ответов прошла успешно.");
} finally {
    db.close();
}