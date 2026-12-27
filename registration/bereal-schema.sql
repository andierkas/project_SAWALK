CREATE TABLE IF NOT EXISTS bereal_events (
    id INTEGER PRIMARY KEY CHECK (id BETWEEN 1 AND 5),
    started_at INTEGER NOT NULL,
    ends_at INTEGER NOT NULL,
    started_by INTEGER NOT NULL,
    CHECK (ends_at > started_at),
    FOREIGN KEY (started_by) REFERENCES reviewers(id)
);

CREATE TABLE IF NOT EXISTS bereal_answers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    event_id INTEGER NOT NULL,
    team_id INTEGER NOT NULL,
    photo_path TEXT NOT NULL,
    submitted_at INTEGER NOT NULL,
    score INTEGER CHECK (score IN (0, 1)),
    reviewed_by INTEGER,
    reviewed_at INTEGER,
    UNIQUE (event_id, team_id),
    CHECK (
        (score IS NULL AND reviewed_by IS NULL AND reviewed_at IS NULL)
        OR
        (score IS NOT NULL AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL)
    ),
    FOREIGN KEY (event_id) REFERENCES bereal_events(id),
    FOREIGN KEY (team_id) REFERENCES teams(id),
    FOREIGN KEY (reviewed_by) REFERENCES reviewers(id)
);