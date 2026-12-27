CREATE TABLE IF NOT EXISTS riddle_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    team_id INTEGER NOT NULL,
    riddle_id TEXT NOT NULL,
    answer_text TEXT,
    photo_path TEXT NOT NULL,
    submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
    score INTEGER CHECK (score IN (0, 1)),
    reviewed_by INTEGER,
    reviewed_at TEXT,

    UNIQUE (team_id, riddle_id),

    CHECK (
        (score IS NULL AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR
        (score IS NOT NULL AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    ),

    FOREIGN KEY (team_id) REFERENCES teams(id),
    FOREIGN KEY (reviewed_by) REFERENCES reviewers(id)
);