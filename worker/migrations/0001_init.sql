PRAGMA foreign_keys = ON;

CREATE TABLE users (
  id TEXT PRIMARY KEY,                -- UUID; נוצר דרך האפליקציה או ה-seed
  name TEXT NOT NULL,
  device_key_hash TEXT UNIQUE          -- SHA-256 של מפתח ה-Shortcuts של המכשיר
);

CREATE TABLE categories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL UNIQUE,
  emoji TEXT NOT NULL DEFAULT '🏷️',
  is_custom INTEGER NOT NULL DEFAULT 0,
  sort INTEGER NOT NULL DEFAULT 0
);

-- מיפוי נרמול בית-עסק -> קטגוריה (סיווג אוטומטי + למידה מעריכה ידנית)
CREATE TABLE merchant_rules (
  merchant_norm TEXT PRIMARY KEY,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON DELETE CASCADE
);

CREATE TABLE budgets (
  id TEXT PRIMARY KEY,
  total_agorot INTEGER NOT NULL CHECK (total_agorot > 0),
  start_date TEXT NOT NULL,            -- YYYY-MM-DD לפי Asia/Jerusalem
  end_date TEXT NOT NULL,              -- YYYY-MM-DD
  end_day_of_month INTEGER NOT NULL DEFAULT 9 CHECK (end_day_of_month BETWEEN 1 AND 28),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL REFERENCES users(id),
  type TEXT NOT NULL CHECK (type IN ('charge','credit')),   -- חיוב | זיכוי/החזר
  amount_agorot INTEGER NOT NULL CHECK (amount_agorot >= 0),
  currency TEXT NOT NULL DEFAULT 'ILS',
  merchant TEXT NOT NULL,
  merchant_norm TEXT NOT NULL,
  category_id INTEGER REFERENCES categories(id) ON DELETE SET NULL,
  payment_method TEXT,
  occurred_at TEXT NOT NULL,           -- ISO timestamp (UTC)
  occurred_date TEXT NOT NULL,         -- YYYY-MM-DD לפי Asia/Jerusalem (לסינון וקיבוצים)
  received_at TEXT NOT NULL DEFAULT (datetime('now')),
  source TEXT NOT NULL CHECK (source IN ('manual','apple_pay')),
  external_event_id TEXT UNIQUE,       -- למניעת קליטה כפולה מ-Shortcuts
  notes TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX idx_tx_occurred_date ON transactions(occurred_date);
CREATE INDEX idx_tx_user ON transactions(user_id);
CREATE INDEX idx_tx_event ON transactions(external_event_id);

-- קטגוריות ברירת מחדל (סעיף 8 באפיון)
INSERT INTO categories (name, emoji, is_custom, sort) VALUES
  ('סופר ומזון', '🛒', 0, 1),
  ('מסעדות ובילויים', '🍽️', 0, 2),
  ('רכב ודלק', '🚗', 0, 3),
  ('תחבורה ציבורית', '🚌', 0, 4),
  ('קניות', '🛍️', 0, 5),
  ('בית וחשבונות', '🏠', 0, 6),
  ('בריאות', '💊', 0, 7),
  ('מנויים', '📺', 0, 8),
  ('לימודים', '📚', 0, 9),
  ('חופשות', '🏖️', 0, 10),
  ('אחר', '🏷️', 0, 99);

-- כללי סיווג בתי עסק מוכרים (יכול להיות למידה נוספת מהמשתמש)
INSERT INTO merchant_rules (merchant_norm, category_id) VALUES
  ('רמי לוי', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('שופרסל', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('יוחננוף', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('ויקטורי', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('מגה מרקט', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('אוסקף', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('מטרו', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('תן בול', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('AM:PM', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('פעמיים', (SELECT id FROM categories WHERE name = 'סופר ומזון')),
  ('דולצה ויטה', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('אורה מועדון', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('פודפוינט', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('מאקדונלד''ס', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('ברגר קינג', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('וסבי', (SELECT id FROM categories WHERE name = 'מסעדות ובילויים')),
  ('הAזות', (SELECT id FROM categories WHERE name = 'רכב ודלק')),
  ('דור אלון', (SELECT id FROM categories WHERE name = 'רכב ודלק')),
  ('סונול', (SELECT id FROM categories WHERE name = 'רכב ודלק')),
  ('פז', (SELECT id FROM categories WHERE name = 'רכב ודלק')),
  ('דן', (SELECT id FROM categories WHERE name = 'תחבורה ציבורית')),
  ('קווים', (SELECT id FROM categories WHERE name = 'תחבורה ציבורית')),
  ('רב קו', (SELECT id FROM categories WHERE name = 'תחבורה ציבורית')),
  ('NetFlow', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('הוט', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('סלקום', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('פרטנר', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('ZERO 012', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('בזק', (SELECT id FROM categories WHERE name = 'בית וחשבונות')),
  ('HOT', (SELECT id FROM categories WHERE name = 'מנויים')),
  ('NETFLIX', (SELECT id FROM categories WHERE name = 'מנויים')),
  ('SPOTIFY', (SELECT id FROM categories WHERE name = 'מנויים')),
  ('YES', (SELECT id FROM categories WHERE name = 'מנויים')),
  ('סופר פרס', (SELECT id FROM categories WHERE name = 'קניות')),
  ('CASTRO', (SELECT id FROM categories WHERE name = 'קניות')),
  ('ELECTRA', (SELECT id FROM categories WHERE name = 'קניות'));
