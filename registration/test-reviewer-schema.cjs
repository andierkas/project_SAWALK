const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const Database = require("better-sqlite3");

const db = new Database(":memory:");
db.pragma("foreign_keys = ON");

try {
    db.exec("CREATE TABLE teams (id INTEGER PRIMARY KEY)");

    const schema = fs.readFileSync(
        path.join(__dirname, "reviewer-schema.sql"),
        "utf8"
    );

    db.exec(schema);

    db.exec(schema);

    db.prepare("INSERT INTO teams (id) VALUES (?)").run(1);
    db.prepare(
        "INSERT INTO reviewers (login, password_hash) VALUES (?, ?)"
    ).run("reviewer-test", "test-hash");

    db.prepare(
        "INSERT INTO team_reviewers (team_id, reviewer_id) VALUES (?, ?)"
    ).run(1, 1);

    assert.throws(() => {
        db.prepare(
            "INSERT INTO team_reviewers (team_id, reviewer_id) VALUES (?, ?)"
        ).run(1, 1);
    });

    db.prepare("INSERT INTO teams (id) VALUES (?)").run(2);

    assert.throws(() => {
        db.prepare(
            "INSERT INTO team_reviewers (team_id, reviewer_id) VALUES (?, ?)"
        ).run(2, 999);
    });

    db.prepare("DELETE FROM teams WHERE id = ?").run(1);
    const assignment = db.prepare(
        "SELECT * FROM team_reviewers WHERE team_id = ?"
    ).get(1);
    
    assert.equal(assignment, undefined);

    console.log("Проверка схемы прошла успешно.");
} finally {
    db.close();
}