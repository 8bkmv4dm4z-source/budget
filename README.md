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

במקום לעבור על המדריך הידני, אפשר פשוט להעתיק את הפרומט כאן ולהדביק אותו לכל אייגנט AI
עם גישה למסוף (Claude, ChatGPT, OpenCode, Cursor וכו'). הפרומט כולל את לינק הריפו ואת
כל השלבים – האייגנט ישאל אתכם רק כשיצטרך משהו (חיבור לחשבון Cloudflare, שמות משתמשים).

```text
Please install and deploy the "budget" app for me, end to end.

Repository: https://github.com/benyairnoam-lang/budget

What it is: a Hebrew RTL budgeting PWA for couples/roommates — a Cloudflare Worker
(TypeScript) backed by a D1 (SQLite) database, with a React/Vite frontend served as
static assets. A README.md in the repo root documents everything; use it as reference.

Do the following in order. Show me the output of each step and pause whenever you
need me to do something (logins, choices, confirmations):

1. Clone the repo: git clone https://github.com/benyairnoam-lang/budget.git
   and cd into it.
2. Check Node.js 20+ is installed (node -v). If it is missing, install it first.
3. Run `npm install`.
4. Run `npx wrangler login`. It opens a browser — I need to log in to my (free)
   Cloudflare account there. Wait until it reports success before continuing.
   If I don't have an account yet, walk me through signing up at
   https://dash.cloudflare.com/sign-up.
5. Run `npx wrangler d1 create budget` and copy the returned `database_id`.
6. Edit wrangler.jsonc: replace the placeholder in d1_databases[0].database_id with
   that value. Ask me if I want a custom worker name and change the top-level `name`
   accordingly (it becomes the app URL).
7. Run `npm run db:migrate:remote` to create the tables.
8. Ask me for the user names and the budget amount for the period, then run:
   `node scripts/seed.mjs --remote --users "Name1,Name2" --budget 3000`
   (substituting my answers). If I prefer, skip seeding — I can create users later
   from inside the app. If keys are written to device-keys.json, tell me the file
   path but NEVER print the key values in the chat.
9. Run `npm run deploy` and tell me the final app URL
   (https://<name>.<your-subdomain>.workers.dev).
10. Verify it works: `curl https://<your-url>/api/state` should return JSON.

After it is live, guide me through the rest:
- On my iPhone: open the URL in Safari → Share → Add to Home Screen to install the PWA.
- In the app: Settings → Users → add each user → press the key button → copy the
  device key immediately (it is shown ONCE; the server only stores its SHA-256 hash).
- For automatic Apple Pay ingestion: open the shared iOS Shortcut
  (https://www.icloud.com/shortcuts/7144e724eded4cbea6daa47b4050ad77), edit it,
  replace the Bearer placeholder with my device key and the worker URL with my
  deployed URL, then enable the shortcut permissions (Run Immediately on,
  Ask Before Running / Notify When Run off).
```

---

## התקנה ידנית (פעם אחת, מהמחשב)

### מה צריך מראש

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

## רישיון

MIT
