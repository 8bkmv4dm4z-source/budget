// יצירת משתמשים ראשוניים + מפתחות מכשיר ל-Shortcuts, ותקציב ברירת מחדל אם הטבלה ריקה.
// אפשר גם לנהל משתמשים ומפתחות ישירות מהאפליקציה (הגדרות ← משתמשים) – ה-seed אופציונלי.
// שימוש: node scripts/seed.mjs [--users "שם1,שם2"] [--budget 3000] [--remote] [--force]
//   --users   : רשימת שמות משתמשים (מפוצלים בפסיק). אם מוזן – נוצרים משתמשים עם מפתחות מכשיר
//   --budget  : סכום תקציב ברירת מחדל בשקלים (רק אם אין תקציב בכלל). ברירת מחדל: 3000
//   --remote  : הפעלה על D1 מרוחק (ברירת מחדל: מקומי)
//   --force   : יצירת מפתח מחדש למשתמש שקיים בקובץ device-keys.json

import { spawnSync } from 'node:child_process';
import { randomBytes, randomUUID, createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const remote = process.argv.includes('--remote');
const force = process.argv.includes('--force');

function argValue(flag) {
  const i = process.argv.indexOf(flag);
  return i !== -1 && process.argv[i + 1] ? process.argv[i + 1] : null;
}

const usersArg = argValue('--users');
const USERS = usersArg
  ? usersArg
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean)
      .map((name) => ({ id: randomUUID(), name }))
  : [];

const budgetArg = Number(argValue('--budget') ?? 3000);

function runSql(command) {
  const args = ['wrangler', 'd1', 'execute', 'DB', remote ? '--remote' : '--local', '--json', '--command', command];
  const res = spawnSync('npx', args, { cwd: root, encoding: 'utf8' });
  if (res.status !== 0) {
    console.error(res.stderr || res.stdout || 'כשל בwrangler d1 execute');
    process.exit(1);
  }
  // wrangler מדפיס לפעמים שורות טקסט לפני ה-JSON
  const out = res.stdout;
  const start = out.indexOf('[');
  return start === -1 ? [] : JSON.parse(out.slice(start));
}

function hashKey(key) {
  return createHash('sha256').update(key).digest('hex');
}

function todayIsrael() {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jerusalem',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date());
}

function computeEndDate(startISO, endDay) {
  const [y, m, d] = startISO.split('-').map(Number);
  if (d <= endDay) return `${startISO.slice(0, 7)}-${String(endDay).padStart(2, '0')}`;
  const next = new Date(Date.UTC(y, m, 1)).toISOString().slice(0, 10);
  const [ny, nm] = next.split('-').map(Number);
  return `${ny}-${String(nm).padStart(2, '0')}-${String(endDay).padStart(2, '0')}`;
}

const keysPath = join(root, 'device-keys.json');
const existing = existsSync(keysPath) ? JSON.parse(readFileSync(keysPath, 'utf8')) : {};
const keys = { ...existing };

console.log(remote ? '⚙️  מפעיל על D1 מרוחק' : '⚙️  מפעיל על D1 מקומי');

// 1) משתמשים + מפתחות (אופציונלי – גם מהאפליקציה אפשר)
for (const u of USERS) {
  let key = force ? null : keys[u.name];
  if (!key) {
    key = randomBytes(24).toString('hex');
    keys[u.name] = key;
    console.log(`   נוצר מפתח חדש ל-${u.name}`);
  } else {
    console.log(`   מפתח קיים נשמר ל-${u.name} (אפשר --force ליצירה מחדש)`);
  }
  runSql(
    `INSERT OR REPLACE INTO users (id, name, device_key_hash) VALUES ('${u.id}', '${u.name}', '${hashKey(key)}');`,
  );
}
if (USERS.length === 0) {
  console.log('   לא הוזנו משתמשים – אפשר להוסיף אותם מאוחר מהאפליקציה (הגדרות ← משתמשים)');
}
if (Object.keys(keys).length > 0) writeFileSync(keysPath, JSON.stringify(keys, null, 2) + '\n', { mode: 0o600 });

// 2) תקציב ברירת מחדל אם אין כלל תקופה
const budgets = runSql('SELECT COUNT(*) AS n FROM budgets;');
const count = Number(budgets?.[0]?.results?.[0]?.n ?? budgets?.[0]?.results?.n ?? 0);
if (count === 0) {
  const start = todayIsrael();
  const endDay = 9;
  const end = computeEndDate(start, endDay);
  const totalAgorot = Math.round(budgetArg * 100);
  runSql(
    `INSERT INTO budgets (id, total_agorot, start_date, end_date, end_day_of_month)
     VALUES ('${randomUUID()}', ${totalAgorot}, '${start}', '${end}', ${endDay});`,
  );
  console.log(`   נוצר תקציב ברירת מחדל: ${budgetArg} ₪, ${start} עד ${end}`);
} else {
  console.log('   תקציב קיים – לא נוצר חדש');
}

console.log('\n✅ ה-seed הושלם.');
if (USERS.length > 0) {
  console.log('🔑 מפתחות המכשיר (בקובץ device-keys.json – לא נכנס ל-Git):');
  for (const u of USERS) {
    console.log(`   ${u.name}: ${keys[u.name]}`);
  }
  console.log('\nהדביקו כל מפתח ל-Shortcut התואם כ-Bearer header:');
  console.log('   Authorization: Bearer <KEY>');
}
