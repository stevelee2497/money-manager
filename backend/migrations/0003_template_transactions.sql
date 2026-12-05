CREATE TABLE template_transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  wallet_id TEXT NOT NULL REFERENCES wallets(id) ON DELETE CASCADE,
  category_id TEXT NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  amount REAL NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('Income', 'Expense')),
  note TEXT,
  created_at TEXT NOT NULL
);
CREATE INDEX ix_template_transactions_user_id ON template_transactions(user_id);
