# Runbook نصب و پذیرش staging مسجد الهادی

**وضعیت:** runbook staging. از زمان انتشار محدود ۲ دسامبر ۲۰۲۶، افزونهٔ نذورات `0.1.12` و تایپوگرافی `1.0.2` روی Production نصب/فعال‌اند و برگهٔ `/donations-preview/` شورت‌کد preview را اجرا می‌کند. این runbook برای staging و تغییرات بعدی است؛ گزارش وضعیت زنده در `live-preview-deployment-2026-12-02.md` ثبت شده است.

**شاخهٔ سورس:** `codex/masjed-alhadi-next-release`

**commit منشأ بسته‌های جاری:** `27b23afff699045b6223f66ce7a544b93ae0a0dd` (ثبت‌شده در manifest شاخهٔ آرتیفکت `codex/artifacts-0.1.12`)

## مرزهای اجرای فعلی

- نصب ZIP از پنل مرورگر و فعال‌سازی دو افزونه روی Production در این اجرای محدود عملاً انجام و با صفحهٔ عمومی بررسی شد؛ این امر شاهد staging مستقل یا backup کامل میزبان نیست.
- WPVibe `1.24.3` روی سایت زنده نصب/فعال است. درخواست‌های فعلی این runbook همچنان به دسترسی و امکانات staging/میزبان وابسته‌اند.
- استفاده از runbook برای تغییرات پوسته، نسخه‌های PHP/WordPress/WooCommerce یا درگاه واقعی روی Production مجاز نیست؛ ابتدا staging جدا و restore آزموده‌شده فراهم شود.
- افزونهٔ زندهٔ نذورات `0.1.12` فقط در حالت preview فعال است؛ در Production سفارش نمی‌سازد و پرداخت بانکی انجام نمی‌دهد. FanAva یا روش پرداخت موجود دست‌کاری نشده‌اند.
- پوستهٔ پیش‌فرض `Twenty Twenty-Five` برای fallback نصب شده اما فعال نیست؛ پوستهٔ فعال `Gutentools Kids 0.1.9` باقی مانده است.
- LiteSpeed Cache `7.9.4` فعال است؛ خانه با `X-LiteSpeed-Cache: hit` پاسخ داد و Cart/Checkout هدر no-cache داشتند. سایر بهینه‌سازی‌ها در این اجرا پیکربندی یا آزموده نشدند.
- تنظیم `woocommerce_ship_to_countries=disabled` در WooCommerce ذخیره و پس از reload تأیید شد؛ تصویر مالک مشکل بحرانی page cache را ثبت کرده بود. پس از فعال‌سازی LiteSpeed، runtime hit ثبت شد و Site Health کامل `0` مشکل بحرانی گزارش کرد. جزئیات و rollback در گزارش انتشار ثبت شده است.

## بسته‌های بررسی‌شده

| بسته | نسخه | SHA-256 |
|---|---:|---|
| پوستهٔ پیش‌نمایشِ کاندید staging | `0.1.10` | `67ec7c62a57c49d9a9879b4b5e98d435a28b726762d441853462df1b305401c0` |
| افزونهٔ نذورات پیش‌نمایش زنده | `0.1.12` | `80c0a982e4ea61458b61833605995bd53fcd7c773e07bd7b653b2bba11095bef` |
| افزونهٔ تایپوگرافی | `1.0.2` | `2a5a4fb3d5bfd55feabf2c1632ebcc4e0c9b0aeb38735195bdcc8bb255192050` |

نسخهٔ انتخابی هر بسته را از `dist/` شاخهٔ آرتیفکت `codex/artifacts-0.1.12` بردارید؛ manifest همان شاخه نسخه‌ها و هش‌ها را به‌صورت یک‌جا ثبت می‌کند. برای بازتولید هش همهٔ فایل‌ها:

```bash
cd /home/mahdiarts/Studio/Github/Masjed-Alhadi-artifacts-update/dist
sha256sum -c SHA256SUMS.txt
```

## Gate صفر: staging قابل‌بازگشت

1. staging روی hostname جدا و با TLS فعال باشد؛ از Production clone جداگانه داشته باشد.
2. backup فایل‌ها و database با ابزار میزبان گرفته شود؛ restoration در staging جداگانه عملاً اجرا و تأیید شود.
3. ایمیل، پیامک، webhook، callback و هر خروجی جانبی staging به مقصد آزمایشی محدود شود.
4. SHA نسخهٔ WordPress، PHP، WooCommerce، پوستهٔ والد و افزونه‌ها؛ وضعیت HPOS؛ صفحه‌های Shop/Cart/Checkout؛ و `wp_template`های ذخیره‌شده ثبت شود.
5. اگر هرکدام قابل تأیید نیست، به نصب بسته‌ها نروید.

## هدف ارتقای PHP بر پایهٔ سازگاری جاری

WPVibe در ۳ دسامبر ۲۰۲۶، PHP زنده را `8.1.34` گزارش کرد. شاخهٔ PHP 8.1 از ۳۱ دسامبر ۲۰۲۵ پشتیبانی رسمی را از دست داده است. WordPress اکنون PHP `8.3+` را توصیه می‌کند و WordPress `7.0+` را با PHP `8.5` fully compatible مستند کرده است. روی staging، PHP `8.5` هدف اول باشد اگر میزبان ارائه می‌کند؛ `8.4` fallback سازگار و `8.3` حداقلِ توصیه‌شده است. PHP `8.6` با وجود انتشار جدید، تا وقتی WordPress و افزونه‌های همین سایت آن را رسماً پشتیبانی/آزموده نکرده‌اند، هدف این انتشار نیست. این انتخاب مشروط به آزمون همهٔ افزونه‌ها، پوستهٔ والد و checkout در staging است؛ روی Production مستقیم ارتقا ندهید.

منابع رسمی: [جدول پشتیبانی PHP](https://www.php.net/supported-versions.php)، [الزامات WordPress](https://wordpress.org/about/requirements/) و [توضیح سازگاری نسخه‌های PHP در WordPress](https://make.wordpress.org/core/2026/05/22/php-support-clarification-2026/).

## ترتیب نصب در staging

### ۱. تایپوگرافی

- `masjed-alhadi-site-typography-1.0.2.zip` را نصب و فقط در staging فعال کنید.
- صفحهٔ خانه، صفحهٔ نوشته، منو، checkout و بوم Site Editor را در `390`, `768`, `1440` پیکسل بررسی کنید.
- بارگذاری فونت محلی، وزن‌ها، عدم درخواست font خارجی، overflow و خوانایی متن فارسی را بررسی کنید.

**Rollback:** افزونه را غیرفعال کنید؛ فایل‌های محتوا و قالب دست‌نخورده می‌مانند.

### ۲. پوستهٔ پیش‌نمایش

- ابتدا وجود پوستهٔ والد `Gutentools` را تأیید کنید؛ پوستهٔ فرزند روی `gutentools` بنا شده است.
- `masjed-alhadi-preview-theme-0.1.10.zip` را از شاخهٔ آرتیفکت نصب کنید؛ SHA-256 آن باید با جدول بالا تطبیق داشته باشد. قبل از فعال‌سازی، Site Editor را باز کنید و الگوهای خانه، معرفی، گزارشات و نذورات آزمایشی را بازبینی کنید.
- قالب‌های ذخیره‌شدهٔ `wp_template` ممکن است از فایل قالب اولویت بالاتری داشته باشند؛ برای هر URL، `source=custom`/`theme` را ثبت و اثر آن را جداگانه مقایسه کنید.
- URLهای فعلی صفحه‌های معرفی و گزارشات را عوض نکنید. مسیر `donations-preview` فقط برای preview است.
- فعال‌سازی پوسته را فقط بعد از ذخیرهٔ تصویر قبل/بعد و پذیرش صفحات در staging انجام دهید.

**Rollback:** پوستهٔ `Gutentools Kids` قبلی را دوباره فعال کنید. اگر محتوای پایگاه‌داده یا global styles تغییر کرده، از backup بازیابی‌شده استفاده کنید؛ تغییر theme به‌تنهایی دادهٔ ذخیره‌شده را پاک نمی‌کند.

### ۳. فرم نذورات آزمایشی

- WooCommerce staging را فعال و واحد فروشگاه و وضعیت HPOS را ثبت کنید.
- ابتدا baseline کپی staging را با نسخهٔ نصب‌شدهٔ Production (`0.1.12`) ثبت کنید؛ سپس بستهٔ نامزد `masjed-alhadi-donations-0.1.15.zip` را با SHA manifest نصب و آزمون کنید. آزمون baseline و candidate را از هم جدا نگه دارید. shortcode آزمایشی را فقط به برگهٔ stagingِ غیرقابل‌دسترسی عمومی اضافه کنید.
- در نسخهٔ `0.1.15` پذیرش دو مرحلهٔ جدا الزامی است: صفحهٔ انتخاب هیچ ورودی مبلغ قابل‌مشاهده‌ای ندارد؛ فقط بعد از «ادامه برای تعیین مبلغ» مبلغ‌های نیت، جمع و مکان اختیاری نمایش داده می‌شوند. بازگشت باید انتخاب‌ها و مبلغ‌ها را حفظ کند.
- فقط در `wp-config.php` staging این دو مقدار آزمون را تعریف کنید؛ به هیچ‌وجه آن‌ها را در Production ثبت نکنید:

  ```php
  define( 'WP_ENVIRONMENT_TYPE', 'staging' );
  define( 'MASJED_DONATION_ENABLE_MOCK', true );
  ```

- پیش از هر اجرای آزمایشی، ایمیل و پیامک سفارش به گیرندهٔ تست محدود و داده‌ها ساختگی باشد.
- سفارش‌های ایجادشده باید `pending` بمانند؛ مسیر Mock نباید `payment_complete()` یا وضعیت پرداخت‌شدهٔ بانکی تولید کند.
- آزمون create/refresh/idempotency، مبلغ نامعتبر، کد نیت تأییدنشده، عدم تطابق استان/شهر، عدم ارسال اطلاعات کارت، و نمایش رسید را ثبت کنید.
- این نسخهٔ افزونه، درگاه پرداخت WooCommerce نیست و نباید FanAva یا روش پرداخت فعال را دست‌کاری کند.

**Rollback:** shortcode آزمایشی را از برگهٔ staging بردارید و افزونه را غیرفعال کنید. سفارش‌های آزمایشی از database به‌طور خودکار حذف نمی‌شوند؛ پس از ثبت شواهد، فقط طبق سیاست data-retention staging پاک‌سازی شوند.

## پذیرش و شواهد

برای هر مرحله، URL staging، timestamp، commit/ZIP SHA، viewport، نتیجهٔ کنسول، screenshot، نتیجهٔ سفارش تست و rollback check ثبت شود. ماتریس حداقلی:

- `390×844`, `768×1024`, `1440×1000`
- خانه، معرفی، گزارشات، آرشیو فروشگاه، checkout فعلی و برگهٔ نذورات آزمایشی
- Tab/Shift+Tab، Escape در dialog، focus visible، zoom `200%`، RTL، متن خطا و محدودیت reduced motion
- ابزارک‌ها و templateهای ذخیره‌شدهٔ فعلی، header/footer، تصویرهای بدون alt، cache و CDN
- پس از پذیرش staging، Page Cache روی صفحهٔ خانه و نذورات، exclusion قطعی Cart/Checkout/My Account، وضعیت logged-in، پاک‌سازی cache هنگام ویرایش محتوا، و تکرار Site Health را ثبت کنید. ESI، minify، combine، QUIC.cloud و object cache را بدون اثبات سازگاری و مالکیت سرویس فعال نکنید.

اگر قالب یا افزونه در Site Editor خطای validation بدهد، checkout تغییر کند، راه‌های پرداخت موجود حذف شوند، callback ناخواسته اجرا شود یا rollback قطعی نباشد، همان مرحله را متوقف و backup را restore کنید.

## Gate جداگانهٔ Production

هیچ بسته‌ای تا تکمیل همهٔ موارد زیر به Production نرود:

1. پذیرش staging و restore drill ثبت‌شده.
2. تصمیم کتبی مسجد دربارهٔ مجازبودن دریافت هر نیت شرعی، متن، حساب مقصد و رسید.
3. قرارداد رسمی و جاری FanAva، sandbox پذیرنده، verify سروری، callback امضاشده، replay protection و idempotency.
4. تطبیق مبلغ/واحد با سفارش WooCommerce و آزمون HPOS روی نسخهٔ واقعی میزبان.
5. برنامهٔ انتشار زمان‌بندی‌شده، backup بلافاصله پیش از انتشار، مانیتورینگ، مالک rollback و آزمون پس از انتشار.

**وضعیت فعلی این gate:** `BLOCKED` — هیچ sandbox/قرارداد جاری یا مجوز نوشتنی staging در این اجرا تأیید نشده است.
