# הפעלת ה-AI באתר

צריך שני מפתחות של OpenRouter: אחד לבוט ואחד ליועץ. כך אם אחד דולף, מבטלים רק אותו. **לא שולחים מפתח לאף אחד ולא מדביקים אותו בקובץ של האתר.**

## 1. יצירת המפתחות

נכנסים ל-https://openrouter.ai/settings/keys ויוצרים שני מפתחות חדשים: `ospulse-bot` ו-`ospulse-advisor`. בכל אחד מגדירים מגבלת קרדיט נמוכה, למשל 1 דולר. האתר מוגדר למודלים חינמיים בלבד, והמגבלה היא הגנה נוספת אם מפתח דולף.

בלי קניית קרדיט יש 50 בקשות חינם ביום לכל החשבון. הבוט משתמש בעד 10, והיועץ בעד 40. אחרי קנייה חד-פעמית של 10 דולר המכסה עולה ל-1,000 ביום, ואז אפשר להגדיל את המספר 40 בקובץ ה-SQL.

אם המודלים החינמיים לא עונים, בודקים ב-https://openrouter.ai/settings/privacy שמותר להשתמש בספקים של מודלים חינמיים. חלק מהם רשאים לשמור את ההודעות.

## 2. הבוט שמוסיף הפצות

1. ב-GitHub, במאגר: **Settings → Secrets and variables → Actions → New repository secret**.
2. שם: `AI_API_KEY`. ערך: המפתח `ospulse-bot`.
3. **Actions → AI Linux Discovery → Run workflow**, כדי להריץ פעם ראשונה. אחר כך הוא רץ לבד כל יום.

## 3. היועץ בצ'אט

ב-Supabase, בפרויקט של האתר:

1. **SQL Editor**: מדביקים את התוכן של `supabase/migrations/20261224000000_advisor_quota.sql` ומריצים.
2. **Edge Functions → Secrets**: מוסיפים `AI_API_KEY` עם המפתח `ospulse-advisor`.
3. **Edge Functions → Deploy a new function → Via Editor**: שם הפונקציה `os-advisor`, ומדביקים את התוכן של `supabase/functions/os-advisor/index.ts`.
4. בהגדרות הפונקציה מכבים את **Verify JWT**. הפונקציה בודקת בעצמה מי פונה אליה וכמה.

אם האתר יעבור לכתובת אחרת, מוסיפים סוד בשם `ALLOWED_ORIGINS` עם הכתובת החדשה, למשל `https://example.com`.

## 4. בדיקת ההגנה על המשתמשים

מריצים ב-SQL Editor. השאילתה רק קוראת ולא משנה כלום:

```sql
select tablename, rowsecurity from pg_tables where schemaname = 'public';
select tablename, policyname, roles, cmd, qual, with_check from pg_policies where schemaname = 'public';
```

בכל טבלה `rowsecurity` צריך להיות `true`.

## 5. מיילים: אימות הרשמה ואיפוס סיסמה

**כתובת האתר.** ב-Supabase, תחת **Authentication → URL Configuration**:
- **Site URL**: `https://eliron8565.github.io/DistroHub/`
- **Redirect URLs → Add URL**: `https://eliron8565.github.io/DistroHub/`

**שליחת המיילים.** השירות המובנה של Supabase שולח רק לחברי הצוות של הפרויקט, ועד 2 הודעות בשעה. כדי שכל משתמש יקבל מייל צריך לחבר שירות שליחה. הדרך הפשוטה בלי דומיין היא חשבון Gmail:

1. פותחים חשבון Gmail נפרד לאתר. לא משתמשים בחשבון האישי, כי הסיסמה שיוצרים בשלב 3 נותנת גישה לתיבה.
2. מפעילים בו אימות דו-שלבי.
3. יוצרים סיסמת אפליקציה: https://myaccount.google.com/apppasswords
4. ב-Supabase, תחת **Authentication → Emails → SMTP Settings**, מפעילים **Enable custom SMTP** וממלאים:
   - Sender email ו-Username: כתובת ה-Gmail החדשה
   - Sender name: `OSPulse`
   - Host: `smtp.gmail.com`, Port: `465`
   - Password: סיסמת האפליקציה

## אם מפתח דלף

מוחקים אותו ב-OpenRouter, יוצרים חדש ומחליפים במקום שבו היה שמור. אין צורך לשנות את הקוד.

## החלפת מודל או ספק

ברירת המחדל היא מודלים חינמיים. ב-`AI_MODEL` אפשר לרשום עד שלושה מודלים מופרדים בפסיקים. מודל בלי `:free` עולה כסף. אפשר להשתמש בכל שירות עם API תואם OpenAI: מגדירים `AI_BASE_URL` ו-`AI_MODEL` (ב-GitHub תחת Variables, וב-Supabase תחת Secrets).
