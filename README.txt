جاهز للنشر (Static Web App)

1) ارفع كل الملفات إلى أي استضافة مجانية:
   - GitHub Pages أو Cloudflare Pages أو أي Hosting عادي.
2) لا ترفع ملف: admin_token_generator_PRIVATE.html (هذا يبقى عندك فقط)
3) افتح admin_token_generator_PRIVATE.html عندك وغيّر App base URL إلى رابط منصتك
4) ولّد رابط لكل طالب. الطالب يفتح الرابط مرة واحدة، بعدها تتقفل على جهازه لمدة 365 يوم.

ملاحظة:
- هذه النسخة مجانية 100% ولا تستخدم API.
- قسم (Ask) يبحث محليًا داخل بنك الأسئلة فقط.
- لتفعيل 200 طالب تحتاج بنك أسئلة كبير فعلاً (حتى يطلع 40 سؤال لكل أسبوع بدون نفاد).


## Book extraction (NEW)
- data/book_questions_extracted_307.csv and .json were extracted automatically from the uploaded textbook PDF.
- These are OPEN questions (no answer key). Use them for reading/practice or convert them to MCQ by adding choices + correct key.


## Book MCQ draft (NEW)
- data/book_mcq_draft_307.json: MCQ draft generated from textbook page text (BOOK chapter).
- These appear in 'Book Questions' section under chapter BOOK.
