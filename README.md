# DocShrink

<div dir="rtl">

כלי חינמי להקטנת קובצי PDF ולפיצול שלהם, בעברית ובאנגלית. הכול קורה בתוך הדפדפן: הקובץ לא נשלח לשום שרת.

**לאתר:** https://haimkr.github.io/DocShrink/

**הוספה למסך הבית:** באנדרואיד פותחים את האתר ב-Chrome ולוחצים על "הוספה למסך הבית". באייפון בוחרים "הוסף למסך הבית" בתפריט השיתוף. האתר נפתח כמו אפליקציה, בלי הורדה מחנות.

מצאתם תקלה או שיש לכם רעיון? [כתבו כאן](https://github.com/haimkr/DocShrink/issues). אל תצרפו קבצים עם מידע אישי, כי כולם יכולים לראות אותם.

**הבהרה:** זה כלי קהילתי, ללא מטרות רווח. הוא ניתן כמו שהוא וללא אחריות. שמרו תמיד את הקובץ המקורי, ובדקו את התוצאה לפני ששולחים אותה.

</div>

A free tool that shrinks PDF files and splits them into smaller parts, in Hebrew and English. Everything runs in the browser, and your files are never uploaded.

**Try it:** https://haimkr.github.io/DocShrink/

**Add it to your home screen:** on Android, open the site in Chrome and tap Add to Home Screen. On iPhone, choose Add to Home Screen in the share menu. It opens like an app, with no app store download.

Found a problem or have an idea? [Open an issue](https://github.com/haimkr/DocShrink/issues). Issues are public, so don't attach files with personal information.

**Disclaimer:** This is a non-commercial community project, provided as is and without warranty of any kind. Always keep your original file and check the result before you send it.

## What it does

- Compresses the images inside a PDF and keeps the text as text where it can
- Splits a PDF by target size, by number of pages, or by page ranges you choose
- Shows the pages before and after, side by side

The page loads its fonts from Google Fonts. Nothing else comes from another site.

## Run it

You need [Bun](https://bun.sh).

```
bun install
bun run dev
bun run build
```

The `dist` folder is a static site that works at any address, including a GitHub Pages sub-path.

## Licenses

The code is under the [MIT license](LICENSE). The build writes `third-party-licenses.txt` with the license of every library the site uses.
