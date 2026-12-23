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
    M[Morning automation] -->|GET /api/notification| W
    P[PWA בדפדפן] -->|REST API| W
    W --> D[(Cloudflare D1)]
    W --> S[Static Assets<br/>web/dist]
```

- **`worker/`** – Cloudflare Worker (TypeScript) עם REST API, אימות מפתח מכשיר, מנוע תקציב, rate limiting
- **`web/`** – React + Vite + Tailwind, PWA עם Service Worker
- **D1** – בסיס נתונים SQL של Cloudflare (כל הסכומים בשקלות־אגורות, מספרים שלמים)

---

## הקמה מחדש (פעם אחת, מהמחשב)

### דרישות

- Node.js 20+
- חשבון Cloudflare חינמי
- `npx wrangler login` (יוביל לפתיחת דפדפן לאימות)

### שלבים

```bash
# 1. התקנת תלויות
npm install

# 2. יצירת בסיס D1 (העתיקו את ה-database_id שהפלט מחזיר)
npx wrangler d1 create budget

# 3. הדבקת ה-database_id אל wrangler.jsonc תחת d1_databases[0].database_id

# 4. הרצת המיגרציות על ה-D1 המרוחק
npm run db:migrate:remote

# 5. (אופציונלי) seed ראשוני – משתמשים + מפתחות + תקציב ברירת מחדל
#    המפתחות נכתבים ל-device-keys.json (gitignored).
#    אפשר גם לוותר על שלב זה וליצור משתמשים מהאפליקציה בהמשך.
node scripts/seed.mjs --remote --users "שם1,שם2" --budget 3000

# 6. פריסה
npm run deploy
```

`wrangler.jsonc` גם מגדיר את `name` ה־Worker – שנו לשם שתרצו (ה־URL יהיה
`https://<name>.<your-subdomain>.workers.dev`).

### פיתוח מקומי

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

שתי האוטומציות תלויות במפתח מכשיר. העותקים המשותפים שמוצעים כאן **מכילים placeholder
במקום מפתח** – אחרי הייצוא חייבים להחליף אותו במפתח שלכם.

### עותקים משותפים (iCloud)

| אוטומציה | קישור |
|---|---|
| קליטת עסקאות | <https://www.icloud.com/shortcuts/efe93584054c41b69329e742b7634338> |
| התראת בוקר | <https://www.icloud.com/shortcuts/efe93584054c41b69329e742b7634338> |

**התקנה:** פתחו את הקישור ← **Get Shortcut** ← בקיצורים שנפתח, ערכו:

1. ב־**Get Contents of URL** (או `POST`/`GET` – תלוי אוטומציה) החליפו את ה־header:
   `Authorization: Bearer PUT_YOUR_KEY_HERE` ← הציבו את המפתח שלכם במקום ה־placeholder
2. החליפו את ה־URL של ה־Worker ב־URL של הפריסה שלכם
3. שמרו

### א. קליטת Apple Pay אוטומטית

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

### ב. התראת בוקר (8:00)

אוטומציה שמופעלת בשעה קבועה ובודקת את המצב העדכני:

1. **Shortcuts ← Automation ← New Automation ← Time of Day** – 08:00, יומי
2. Action: **Get Contents of URL**:
   `GET https://<your-worker>/api/notification` עם header
   `Authorization: Bearer <YOUR_DEVICE_KEY>`
3. Action: **Show Notification** – ב־body הדביקו את המשתנה `Shortcut Input` (השרת מחזיר
   טקסט עברית מוכן: זמין היום, יתרה לתקופה, אחוז ניצול, ימים שנותרו)
4. כבו **Notify When Run**, הפעילו **Run Immediately**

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

## English quick start

A Hebrew RTL budgeting PWA for couples/roommates with a cumulative daily budget engine,
deployed as a Cloudflare Worker + D1, with iOS Shortcuts integration for automatic Apple Pay
expense ingestion and a morning notification.

```bash
npm install
npx wrangler d1 create budget     # paste the database_id into wrangler.jsonc
npm run db:migrate:remote
node scripts/seed.mjs --remote --users "Alice,Bob" --budget 3000   # optional
npm run deploy
```

- Manage users and generate device keys **from the app itself** (Settings → Users). Only the
  SHA-256 hash is ever sent to the server.
- `npm test` runs 41 unit tests covering the budget engine, money math and date logic.
- Full setup, Shortcuts automations and API docs are in Hebrew above.

## רישיון

MIT
