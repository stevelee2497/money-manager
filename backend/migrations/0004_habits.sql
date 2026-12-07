CREATE TABLE habits (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  icon TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX ix_habits_user_id ON habits(user_id);

CREATE TABLE habit_logs (
  id TEXT PRIMARY KEY,
  habit_id TEXT NOT NULL REFERENCES habits(id) ON DELETE CASCADE,
  log_date TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX ix_habit_logs_habit_id_log_date ON habit_logs(habit_id, log_date);
