# תקציב משותף (Budget)

אפליקציית PWA בעברית לניהול תקציב משותף (זוג, משפחה או כל צוות קטן) עם **תקציב יומי מצטבר**:
במקום "כמה נשאר בסוף החודש" – האפליקציה מחשבת כמה מותר לנצל *היום*, בהתאם ליום שחלף בתקופה.
כל שקל שלא נוצל עובר מצבירה לתקופה הבאה באופן טבעי.

## מסכים

| בית | הוספת הוצאה | סטטיסטיקות |
| --- | --- | --- |
| ![בית](docs/screenshots/01-dashboard.jpg) | ![הוספת הוצאה](docs/screenshots/02-add-expense.jpg) | ![סטטיסטיקות](docs/screenshots/03-stats.jpg) |

| הגדרות | ניהול משתמשים ומפתחות מכשיר |
| --- | --- |
| ![הגדרות](docs/screenshots/04-settings.jpg) | ![משתמשים](docs/screenshots/05-users.jpg) |

## פיצ'רים

- 📊 **דשבורד** – זמין להיום, נוצל היום, יתרה לתקופה, אחוז ניצול, התקדמות יומית
- 💳 **קליטת Apple Pay אוטומטית** – עסקאות מהאייפון נכנסות דרך Quick Shortcuts ללא פתיחת אפליקציה
- ➕ **הוצאות ידניות** עם סיווג אוטומטי לקטגוריות (כולל למידה מסיווגים ידניים)
- 🔁 **תקופות** – סיום תקופה ביום קבוע (ברירת מחדל: ה־9 לחודש), מעבר ידני לתקופה חדשה, היסטוריית תקופות
- 🔐 **מפתחות מכשיר** – כל משתמש מקבל מפתח משלו לאוטומציות; השרת שומר רק Hash (SHA-256)
- 📈 **סטטיסטיקות** – לפי יום, קטגוריה, משתמש ואמצעי תשלום + תחזית לסוף התקופה
- 📤 **ייצוא CSV** של כל העסקאות
- 🌙 **PWA מלא** – התקנה למסך הבית, מצב כהה, RTL

## ארכיטקטורה

```mermaid
flowchart LR
    A[iPhone · Quick Shortcuts] -->|POST /api/transactions<br/>Bearer device key| W[Cloudflare Worker]
    P[PWA בדפדפן] -->|REST API| W
    W --> D[(Cloudflare D1)]
    W --> S[Static Assets<br/>web/dist]
```

- **`worker/`** – Cloudflare Worker (TypeScript) עם REST API, אימות מפתח מכשיר, מנוע תקציב, rate limiting
- **`web/`** – React + Vite + Tailwind, PWA עם Service Worker
- **D1** – בסיס נתונים SQL של Cloudflare (כל הסכומים בשקלות־אגורות, מספרים שלמים)

---

## התקנה בעזרת AI (הדרך המומלצת)

יש מוצר קיים שקל העתקה — אפשר לבקש מכל עוזר AI עם גישה למסוף (Claude, ChatGPT עם Code Interpreter מוגבל, OpenCode, Cursor וכו') לעשות את ההתקנה בשבילכם. פתחו את הפרומט הבא, הדביקו לעוזר יחד עם הקוד של הריפו, ולכו אחריו:

```text
Install and deploy the "budget" app from this repository for me.

What it is: a Hebrew RTL budgeting PWA for couples/roommates — a Cloudflare Worker
(TypeScript) with a D1 (SQLite) database, plus a React/Vite frontend served as static
assets. The README.md in the repo root has the manual instructions; follow them.

Do these steps in order, showing me the output of each and pausing when I need to act:

1. Check Node.js 20+ is installed (node -v). If not, install it first.
2. Run `npm install`.
3. Run `npx wrangler login`. This opens a browser — tell me to finish the Cloudflare
   login and wait until it reports success. (If already logged in, it will say so.)
4. Run `npx wrangler d1 create budget`. Copy the returned `database_id` from the output.
5. Edit `wrangler.jsonc`: paste that value into d1_databases[0].database_id, replacing
   the placeholder. Also change the top-level `name` if I gave you a different worker name.
6. Run `npm run db:migrate:remote` to create the tables.
7. Ask me if I want to seed users and a budget now. If yes:
   `node scripts/seed.mjs --remote --users "Name1,Name2" --budget 3000`
   (I can also create users later from inside the app — that's fine.)
   If keys are generated, they are written to device-keys.json — tell me the path,
   but do NOT print the key values in the chat.
8. Run `npm run deploy` and report the final worker URL
   (https://<name>.<your-subdomain>.workers.dev).
9. Verify: `curl https://<your-url>/api/state` should return JSON.

After it's live, explain to me:
- Open the URL in Safari on my iPhone → Share → Add to Home Screen to install the app.
- In the app: Settings → Users → add each user → press the key button → copy the
  device key. It is shown ONCE; only its SHA-256 hash is stored on the server.
- To get Apple Pay transactions automatically, set up the iOS Shortcut described in
  the README: replace the placeholder Bearer key with my device key and replace the
  worker URL with my deployed URL, then enable the shortcut permissions.
```

---

## התקנה ידנית (פעם אחת, מהמחשב)

### מה צריך beforehand

- מחשב עם **Node.js 20+** (לבדוק: `node -v`)
- **חשבון Cloudflare חינמי** – אם אין, נרשמים בחינם ב־dash.cloudflare.com/sign-up
- כ־5 דקות

### שלב אחרי שלב

1. **הורידו את הקוד** – כפתור ירוק `Code` ב־GitHub ← Download ZIP, או `git clone`
2. **התקינו תלויות** – בתיקיית הפרויקט:
   ```bash
   npm install
   ```
3. **התחברו ל־Cloudflare** – ייפתח דפדפן, מתחברים עם החשבון ומאשרים:
   ```bash
   npx wrangler login
   ```
4. **צרו בסיס נתונים** – הפקודה מחזירה שורה עם `database_id`:
   ```bash
   npx wrangler d1 create budget
   ```
5. **הדביקו את ה־database_id** – פתחו את `wrangler.jsonc` והחליפו את
   `PUT_YOUR_D1_DATABASE_ID_HERE` בערך שקיבלתם.
   (אופציונלי: שנו את `name` בראש הקובץ לשם שתרצו – זה יהיה שם ה־URL של האפליקציה.)
6. **צרו את הטבלאות** –
   ```bash
   npm run db:migrate:remote
   ```
7. **פרסו** – בסוף הפלט יופיע הכתובת של האפליקציה שלכם:
   ```bash
   npm run deploy
   ```
8. **פתחו את ה־URL באייפון** והתקינו למסך הבית (ראו "התקנת האפליקציה" למטה)
9. **צרו משתמשים ומפתחות מתוך האפליקציה** – הגדרות ← משתמשים (הסעיף הבא)

> שלב אופציונלי במקום 8: ניתן גם לזרוע משתמשים ותקציב מהטרמינל –
> `node scripts/seed.mjs --remote --users "שם1,שם2" --budget 3000`
> המפתחות נכתבים ל־`device-keys.json` (לא נכנס ל־Git). אפשר גם לוותר על כך
> וליצור משתמשים מהאפליקציה בהמשך.

### פיתוח מקומי (אופציונלי)

```bash
npm run db:migrate:local   # מיגרציות על D1 מקומי
node scripts/seed.mjs      # seed מקומי
npm run dev:api            # Worker על פורט 8787
npm run dev:web            # Vite על פורט 5173 (proxy ל-8787)
npm test                   # 41 טסטים (מנוע תקציב, כסף, תאריכים)
```

---

## התקנת האפליקציה

1. פתחו את ה־URL ב־Safari באייפון
2. Share ← **Add to Home Screen**
3. האפליקציה נפתחת כ־PWA עצמאי עם מצב כהה מובנה

---

## ניהול משתמשים ומפתחות מכשיר (מתוך האפליקציה)

בלי טרמינל – הכל מהטלפון:

1. כנסו ל־**הגדרות ← משתמשים**
2. הוסיפו משתמש (שם בלבד)
3. לחצו **יצירת מפתח** – המפתח נוצר **בדפדפן שלכם**, לשרת נשלח רק ה־SHA-256 שלו
4. **המפתח מוצג פעם אחת בלבד** – העתיקו אותו מיד (`Authorization: Bearer <KEY>`)

מפתח מכשיר הוא למעשה הסיסמה של המשתמש לאוטומציות. איבדתם? לוחצים **מפתח חדש** – נוצר מפתח
אחר והקודם מבוטל מיד.

> יצרתם מפתח דרך ה־seed? המפתחות הגולמיים בקובץ `device-keys.json` בשורש הפרויקט
> (לא נכנס ל־Git). אפשר למחוק את הקובץ אחרי שהעתקתם אותם.

---

## אוטומציות iOS Shortcuts

קליטת העסקאות תלויה במפתח מכשיר. העותק המשותף שמוצע כאן **מכיל placeholder במקום מפתח** –
אחרי הייצוא חייבים להחליף אותו במפתח שלכם.

### עותק משותף (iCloud)

| אוטומציה | קישור |
|---|---|
| קליטת עסקאות | <https://www.icloud.com/shortcuts/7144e724eded4cbea6daa47b4050ad77> |

**התקנה:** פתחו את הקישור ← **Get Shortcut** ← בקיצורים שנפתח, ערכו:

1. ב־**Get Contents of URL** החליפו את ה־header:
   `Authorization: Bearer PUT_YOUR_KEY_HERE` ← הציבו את המפתח שלכם במקום ה־placeholder
2. החליפו את ה־URL של ה־Worker ב־URL של הפריסה שלכם
3. שמרו
4. **הפעילו את ההרשאות** – בפעם הראשונה שהשורטקארט פועל, iOS יבקש אישור שליחת
   רשת/GET-POST; אישרו. אם השורטקארט משולב אוטומציה, ודאו שהיא מופעלת:
   **Run Immediately** מופעל ו־**Ask Before Running / Notify When Run** כבוי.

### קליטת Apple Pay אוטומטית

Quick Shortcuts שולח כל עסקת Apple Pay חדשה ל־Worker:

```
POST https://<your-worker>/api/transactions
Authorization: Bearer <YOUR_DEVICE_KEY>
Content-Type: application/json

{
  "merchant": "מסעדה סביבון",   // שם בית העסק (חובה)
  "amount": 42.5,              // סכום בשקלים (חובה)
  "currency": "ILS",
  "timestamp": "<date>",       // אופציונלי
  "eventId": "<unique-id>"     // אופציונלי – מניעת כפילויות בריטריי
}
```

השרת מסווג את בית העסק אוטומטית (ולומד מסיווגים ידניים), מייחס את העסקה למשתמש
שברשות המפתח, ומונע כפילויות.

---

## מבנה הפרויקט

```
budget/
├── worker/            # Cloudflare Worker (API + מנוע תקציב)
│   ├── src/
│   └── migrations/    # סקמת D1
├── web/               # React PWA
├── scripts/           # seed, יצירת אייקונים
└── wrangler.jsonc     # הגדרות Worker + D1
```

## נוסחאת התקציב

```
dailyBase = floor(total_agorot / total_days)
allowed(today) = floor(total_agorot × elapsed_days / total_days)
available_today = allowed(today) − spent_total
```

בלי עיגולים ש"מחליקים" אגורות – כל החישובים בשקלות־אגורות שלמות.

---

## English

A Hebrew RTL budgeting PWA for couples/roommates with a cumulative daily budget engine,
deployed as a Cloudflare Worker + D1, with iOS Shortcuts integration for automatic Apple Pay
expense ingestion.

**Easiest path:** copy the English prompt in the "התקנה בעזרת AI" section above into your AI
assistant of choice and let it install everything for you.

Manual path (summary): `npm install` → `npx wrangler login` → `npx wrangler d1 create budget`
(paste the `database_id` into `wrangler.jsonc`) → `npm run db:migrate:remote` →
`npm run deploy`. Then create users and device keys **from the app itself**
(Settings → Users) — only the SHA-256 hash is ever sent to the server.

- `npm test` runs 41 unit tests covering the budget engine, money math and date logic.
- Full setup, Shortcuts guide and API docs are in Hebrew above.

## רישיון

MIT
