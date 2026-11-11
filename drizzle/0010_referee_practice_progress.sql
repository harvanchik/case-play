CREATE TABLE IF NOT EXISTS referee_practice_progress (
 account_id TEXT NOT NULL REFERENCES caseplay_accounts(id) ON DELETE CASCADE,
 exercise_key TEXT NOT NULL,
 created_at TEXT NOT NULL,
 PRIMARY KEY (account_id, exercise_key)
);
