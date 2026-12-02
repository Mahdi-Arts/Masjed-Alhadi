# Rollback plan

No commit, push, deploy, or production change was performed.

Current inspection confirms `/home/mahdiarts/Studio/Github/Masjed-Alhadi` is the Git root, `origin` points to `Mahdi-Arts/Masjed-Alhadi`, and `HEAD` is the shallow/grafted reference `c9effc1eb5e44ca3e66285bd8fef867f94150dd2`. Project files in the worktree are untracked. This means Git does not contain a per-file rollback for the prepared tree. Do not run `git clean`, `git reset`, or bulk deletion; those could remove user work. For local preview recovery, use the named Playground backup only for the installed theme directory. Before editing more source files or deploying, make a file-level archive of the exact reviewed state and record its manifest; preserve that archive outside the checkout.

An earlier source checkpoint was created at `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T003831Z/`. It contains 162 regular project files and its archive SHA-256 is `dac9b5043ac36cfc51df8a5265ebf1092b4f3ad019497187ad82c2ce04bf3748`; it records the worktree as it stood at that timestamp and has since been superseded.

The full source checkpoint `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T005600Z/` contains `checkout-snapshot.tar.gz` and a per-file `SHA256SUMS.txt` manifest. It predates later documentation and local donation-plugin updates and is not an exact snapshot of today's worktree. Verified file-level pre-edit copies cover the changed reports at `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T012847Z-wp-order-qa/`, `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T013000Z-liveinfo/`, `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T013000Z-rollbackdoc/`, `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T014915Z-final-qa/`, and `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T015000Z-rollback-final/`. The plugin files before the `0.1.6` outcome-handling fix are at `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T013300Z-outcome-ui/`. These are recovery copies of prior local files, not a backup of the live WordPress site. No checkpoint contains a browser cookie or payment credential.

Before any future deployment, create a verified clean checkout of `Mahdi-Arts/Masjed-Alhadi`, copy the reviewed file set into a branch, run the QA gates again, and obtain owner approval for the official logo, donation taxonomy, provider, callback policy, and production credentials.

## Snapshot محلی تازه — ۲ دسامبر ۲۰۲۶

پس از به‌روزرسانی قالب پیش‌نمایش به `0.1.4`، snapshot فعلی در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-current-preview-audit/` ساخته شد. آرشیو `checkout-snapshot.tar.gz` شامل ۱۶۵ فایل عادی checkout است؛ metadata گیت عمداً داخل snapshot نیست. همهٔ محتوا با `SHA256SUMS.txt` فایل‌به‌فایل با آرشیو تطبیق داده شد. SHA-256 آرشیو: `c2aeed8d615fd169f74abb1cec4a3f4dea56116df28279ba17bc47b9ab83ebcc`؛ SHA-256 manifest: `124713ad0c5d23c5b02749958a5885597b17607c2446065482fde761d7497332`.

این snapshot فقط نقطهٔ بازگشت سورس/پیش‌نمایش محلی است. backup پایگاه داده و فایل‌های هاست `m-hadi.ir` یا آزمون restore آن نیست و شرط انتشار سایت زنده را برآورده نمی‌کند.

## Snapshot پس از رسید به‌روزشدهٔ 0.1.7 — ۲ دسامبر ۲۰۲۶

Snapshot بعدی در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-receipt-0.1.7/` ساخته شد. آرشیو شامل ۱۶۷ فایل checkout (بدون metadata گیت) است و محتوا با manifest تطبیق داده شد. SHA-256 آرشیو `930c5b94475882cd7fc695d274bf33be6ef772eed65544f43e3db667eb5e7b27` و SHA-256 manifest `80c45c145ca7eb76bf82fa02d8929b10a14ba4b1ba908dc925668b1c0f664aa6` است. این نیز فقط snapshot فایل‌های محلی است؛ backup سایت/پایگاه دادهٔ `m-hadi.ir` محسوب نمی‌شود.

## Snapshot پس از سلسله‌مراتب وزن Vazirmatn — ۲ دسامبر ۲۰۲۶

Snapshot در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-vazirmatn-weights/` شامل ۱۶۸ فایل checkout (بدون metadata گیت) است. پس از آخرین اصلاح selector تیتر `h1` دوباره ساخته شد: SHA-256 آرشیو `839206b9380b7d9ff88290703fd621afba07dcf75a080158e4a4319bddab6bc7` و manifest `74b233508c8a7bd1e01529e805040c975c44f587204d6b5531eb2dd4e98fc2f5` است؛ همهٔ فایل‌های manifest در آرشیو با منبع تطبیق داده شدند. این snapshot فقط سورس/پیش‌نمایش محلی است و backup سایت عمومی یا پایگاه داده نیست. پوستهٔ preview `0.1.5` آماده است اما نصب تازه‌اش در Playground انجام نشد؛ برای برگشت از نصب آزمایشی، پوستهٔ والد `Gutentools Kids` را فعال کن.

## Snapshot پس از ممیزی الگوی بلوکی و پوستهٔ preview 0.1.6 — ۲ دسامبر ۲۰۲۶

در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-block-template-audit/`، آرشیو شامل ۱۶۹ فایل checkout است و همهٔ فایل‌های manifest با آرشیو تطبیق داده شدند. SHA-256 آرشیو `d642004c3956762558bfd62ceb9d368003706a4a2e4ffdbfd6c3ee0f7294c053` و manifest `593e1de234801ba4776b0ec021ee675dd0463d654ed2ad785291e9cb87b3f456` است. این نقطهٔ بازگشت فقط فایل‌های محلی است، نه پایگاه داده یا سایت زنده.

## بازگشت تایپوگرافی

برای بازگشت فایل‌های پیش‌نمایش، از `dist/masjed-alhadi-preview-theme-0.1.6.zip` و برای افزونهٔ مستقل از `dist/masjed-alhadi-site-typography-1.0.1.zip` استفاده کن. روی سایت زنده چیزی نصب یا تغییر نشده است؛ backup سایت از این بسته‌ها ساخته نمی‌شود.

## Snapshot نهایی این دور تایپوگرافی — ۲ دسامبر ۲۰۲۶

Snapshot checkout در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-vazirmatn-weights-final/` شامل ۱۷۷ فایل و manifest جداگانه است. SHA-256 آرشیو `f191f364ff510250740e716ae2c1416c9f79d5a2b234d5df2354dd6d56c6c8b3` و manifest `21e200f944c19eacebd67dd85f7c8ac99ea7625b6cb78944e4d21c900889874b` است. آرشیو با manifest فایل‌به‌فایل تطبیق داده شد. این snapshot فقط سورس/پیش‌نمایش محلی است.

## بازگشت فایل‌های نصب‌شده در WordPress Playground

پیش از همگام‌سازی محلی پوسته و تایپوگرافی `0.1.7/1.0.2`، ۳۵ فایل از پوشه‌های نصب‌شده در `/tmp/masjed-alhadi-playground-node24/backups/20261202T-preview-0.1.3-before-0.1.7/` کپی شدند. نسخهٔ نذورات `0.1.5` نیز پیش از همگام‌سازی محلی `0.1.7` با ۱۳ فایل در `/tmp/masjed-alhadi-playground-node24/backups/20261202T-preview-donations-0.1.5-before-0.1.7/` نگه‌داری شد. هر دو مسیر `SHA256SUMS.json` دارند.

برای rollback فایل‌ها، پوشه‌های backup را به مسیرهای متناظر `wp-content/themes/masjed-alhadi-preview` و `wp-content/plugins/masjed-alhadi-site-typography` و `wp-content/plugins/masjed-alhadi-donations` برگردان. این کپی‌ها پایگاه دادهٔ Playground را عقب نمی‌برند: سفارش‌های آزمایشی محلی `#32` و `#33` باقی می‌مانند و هیچ پرداخت بانکی ندارند. این مسیرها `/tmp` محلی‌اند و پشتیبان سایت زنده نیستند.

## Snapshot سورس پس از QA پوستهٔ preview 0.1.8 — ۲ دسامبر ۲۰۲۶

پس از اصلاح CSS، نصب محلی، بسته‌بندی و ثبت screenshotهای `75–86`، snapshot در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-final-preview-0.1.8-review/` ساخته شد. آرشیو شامل ۲۱۸ فایل است؛ SHA-256 آرشیو `520aa6ba4913c67409cf91a929c34657106ec674ba2e90f326757d378ed4c1a9` و manifest `ae3891024ce3a3e2477950cd70d6ea09fa1abec3fbcd224449c1ff32fc11f945` است. تطبیق فایل‌به‌فایل با سورس موفق بود. snapshot هنگام ساخت، پیش از درج همین یادداشت rollback و ردیف audit نهایی بود؛ archive دقیق‌ترِ پایان اجرا در گزارش تحویل ثبت می‌شود. این‌ها فقط فایل‌های محلی checkout هستند، نه backup میزبان یا پایگاه دادهٔ `m-hadi.ir`.

## Snapshot نهایی تحویل — ۲ دسامبر ۲۰۲۶

نسخهٔ نهایی checkout در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-delivery-review/checkout-snapshot.tar.gz` با manifest جداگانه ذخیره شده است. آرشیو و هر فایل manifest فایل‌به‌فایل تطبیق داده شدند؛ checksum آرشیو، checksum manifest و شمار فایل‌ها در `DELIVERY-SHA256.txt` همان پوشه ثبت شده‌اند. این snapshot فقط checkout محلی است و backup یا restore آزموده‌شدهٔ میزبان/پایگاه‌دادهٔ `m-hadi.ir` نیست.

## Snapshot پیش از اصلاح فاصلهٔ هدر — ۲ دسامبر ۲۰۲۶

در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-mobile-header-gap-before-fix/`، snapshot checkout شامل ۲۰۵ فایل است؛ `.git` و فایل‌های env محرمانه وارد نشدند. SHA-256 آرشیو `d17f138ac43ce74023ad28dcfae589bf88b93243f59edd9562e7cf5749a75f70` و manifest `d271640318bdcecfbaaf647a14642f281204177a36604e5970c6d293ad90e194` است. همهٔ محتوای آرشیو با فایل‌های لحظهٔ snapshot تطبیق داده شد.

پیش از همگام‌سازی محلی پوستهٔ `0.1.8`، نسخهٔ `0.1.7` فایل `style.css` و `assets/site.css` در `/tmp/masjed-alhadi-playground-node24/backups/20261202T-playground-header-gap-0.1.7-before-0.1.8/` با manifest نگه‌داری شد. برای rollback محلی، همین دو فایل را به `wp-content/themes/masjed-alhadi-preview/style.css` و `assets/site.css` برگردان. بستهٔ قابل نصبِ قبلی نیز `dist/masjed-alhadi-preview-theme-0.1.7.zip` است. تغییر auth salts در `wp-config.php` محلی را با بازیابی نشست قدیمی برنگردان؛ آن کلیدها برای بی‌اعتبارکردن کوکی محلی چرخانده شدند. این snapshot و فایل‌ها backup سایت زنده یا پایگاه داده نیستند.


## بازگشت بازآرایی بلوکی پوستهٔ preview `0.1.9` — ۲ دسامبر ۲۰۲۶

پیش از تغییر، کل پوشهٔ پوستهٔ منبع و کپی نصب‌شدهٔ Playground در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T072932Z-before-block-template-refactor/` نگه‌داری و برای فایل‌ها manifest SHA-256 ثبت شد. برای بازگرداندن preview محلی، محتویات `wordpress-theme/masjed-alhadi-preview/` را از این snapshot به پوشهٔ منبع و پوشهٔ `playground-installed-theme/` را به مسیر theme محلی برگردان. بستهٔ قبل از تغییر `0.1.8` هم در `dist/` باقی می‌ماند. این backup به سایت زنده یا پایگاه‌دادهٔ `m-hadi.ir` مربوط نیست.

## Snapshot بررسی پوستهٔ بلوکی `0.1.9` — ۲ دسامبر ۲۰۲۶

Snapshot مستقل این checkout در `/home/mahdiarts/.local/share/masjed-alhadi/backups/20261202T-final-0.1.9-block-editor-review/checkout-snapshot.tar.gz` نگه‌داری شده و SHA-256 آن در فایل کنار archive با نام `SHA256SUMS` ثبت است. Archive با فهرست فایل‌ها قابل خواندن است؛ این نسخه شامل بستهٔ پوسته، گزارش QA و ۱۲ تصویر رندر محلی می‌شود. هیچ داده‌ای از سایت زنده یا پایگاه‌داده در آن نیست.
