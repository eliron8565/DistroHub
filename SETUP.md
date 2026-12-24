# הפעלת ה-AI באתר

צריך מפתח אחד של Gemini, ושומרים אותו בשני מקומות סודיים. **לא שולחים את המפתח לאף אחד ולא מדביקים אותו בקובץ של האתר.**

## 1. יצירת מפתח

נכנסים ל-https://aistudio.google.com/apikey ויוצרים מפתח חדש. כדי שלא יהיו חיובים, משתמשים בפרויקט שלא מוגדר בו חיוב.

## 2. הבוט שמוסיף הפצות

1. ב-GitHub, במאגר: **Settings → Secrets and variables → Actions → New repository secret**.
2. שם: `AI_API_KEY`. ערך: המפתח.
3. **Actions → AI Linux Discovery → Run workflow**, כדי להריץ פעם ראשונה. אחר כך הוא רץ לבד כל יום.

## 3. היועץ בצ'אט

ב-Supabase, בפרויקט של האתר:

1. **SQL Editor**: מדביקים את התוכן של `supabase/migrations/20261224000000_advisor_quota.sql` ומריצים.
2. **Edge Functions → Secrets**: מוסיפים `AI_API_KEY` עם המפתח.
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

## אם מפתח דלף

מוחקים אותו ב-Google AI Studio, יוצרים חדש ומחליפים בשני המקומות. אין צורך לשנות את הקוד.

## החלפת ספק AI

אפשר להשתמש בכל שירות עם API תואם OpenAI: מגדירים `AI_BASE_URL` ו-`AI_MODEL` (ב-GitHub תחת Variables, וב-Supabase תחת Secrets).
