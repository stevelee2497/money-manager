ALTER TABLE habits ADD COLUMN sort_order INTEGER NOT NULL DEFAULT 0;

UPDATE habits SET sort_order = (
  SELECT COUNT(*) FROM habits o
  WHERE o.user_id = habits.user_id AND (o.created_at < habits.created_at OR (o.created_at = habits.created_at AND o.id < habits.id))
);
