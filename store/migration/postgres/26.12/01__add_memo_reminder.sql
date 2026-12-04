CREATE TABLE memo_reminder (
  id SERIAL PRIMARY KEY,
  memo_id INTEGER NOT NULL,
  user_id INTEGER NOT NULL,
  remind_ts BIGINT NOT NULL,
  delivered_ts BIGINT DEFAULT NULL,
  created_ts BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()),
  updated_ts BIGINT NOT NULL DEFAULT EXTRACT(EPOCH FROM NOW()),
  UNIQUE (memo_id, user_id),
  FOREIGN KEY (memo_id) REFERENCES memo(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES "user"(id) ON DELETE CASCADE
);

CREATE INDEX idx_memo_reminder_due ON memo_reminder(delivered_ts, remind_ts);
