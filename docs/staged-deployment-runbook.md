# Runbook نصب و پذیرش staging مسجد الهادی

**وضعیت:** آماده برای اجرای staging؛ روی `m-hadi.ir` اجرا نشده است.

**شاخهٔ سورس:** `codex/masjed-alhadi-next-release`

**کد سورس بسته‌ها:** `33a91d14200e26ee75d0a62a84461ed9eb91d263`

## مرزهای اجرای فعلی

- WPVibe در `site_info` احراز‌شده اما فقط خواندنی است؛ اتصال نوشتنی و آپلود آزموده نشده.
- افزونهٔ اتصال WPVibe روی سایت زنده `missing` گزارش شد. سایت staging مستقل و backup/restore آزموده‌شده ارائه نشده است.
- پس این runbook دستور مستقیم Production نیست. اجرای آن فقط روی staging جدا و پس از تأیید backup قابل‌بازگردانی مجاز است.
- افزونهٔ نذورات `0.1.7` Mock-only است؛ FanAva و هیچ روش پرداخت واقعی را جایگزین یا تغییر نمی‌دهد.

## بسته‌های بررسی‌شده

| بسته | نسخه | SHA-256 |
|---|---:|---|
| پوستهٔ پیش‌نمایش | `0.1.9` | `75e2cc2d481e086ff55e790ad3efb3b7972660d719431e93aaacaf091f4fcfc9` |
| افزونهٔ نذورات آزمایشی | `0.1.7` | `4fc2b4313f84a3bd81523588e5ddcf36e84540ebb17d612133d45ddd78404e52` |
| افزونهٔ تایپوگرافی | `1.0.2` | `2a5a4fb3d5bfd55feabf2c1632ebcc4e0c9b0aeb38735195bdcc8bb255192050` |

آرشیوها در `dist/` هستند. پیش از بارگذاری، در checkout همین commit اجرا شود:

```bash
cd /home/mahdiarts/Studio/Github/Masjed-Alhadi-codex-next
(cd dist && sha256sum -c SHA256SUMS.txt)
```

## Gate صفر: staging قابل‌بازگشت

1. staging روی hostname جدا و با TLS فعال باشد؛ از Production clone جداگانه داشته باشد.
2. backup فایل‌ها و database با ابزار میزبان گرفته شود؛ restoration در staging جداگانه عملاً اجرا و تأیید شود.
3. ایمیل، پیامک، webhook، callback و هر خروجی جانبی staging به مقصد آزمایشی محدود شود.
4. SHA نسخهٔ WordPress، PHP، WooCommerce، پوستهٔ والد و افزونه‌ها؛ وضعیت HPOS؛ صفحه‌های Shop/Cart/Checkout؛ و `wp_template`های ذخیره‌شده ثبت شود.
5. اگر هرکدام قابل تأیید نیست، به نصب بسته‌ها نروید.

## ترتیب نصب در staging

### ۱. تایپوگرافی

- `masjed-alhadi-site-typography-1.0.2.zip` را نصب و فقط در staging فعال کنید.
- صفحهٔ خانه، صفحهٔ نوشته، منو، checkout و بوم Site Editor را در `390`, `768`, `1440` پیکسل بررسی کنید.
- بارگذاری فونت محلی، وزن‌ها، عدم درخواست font خارجی، overflow و خوانایی متن فارسی را بررسی کنید.

**Rollback:** افزونه را غیرفعال کنید؛ فایل‌های محتوا و قالب دست‌نخورده می‌مانند.

### ۲. پوستهٔ پیش‌نمایش

- ابتدا وجود پوستهٔ والد `Gutentools` را تأیید کنید؛ پوستهٔ فرزند روی `gutentools` بنا شده است.
- `masjed-alhadi-preview-theme-0.1.9.zip` را نصب کنید؛ قبل از فعال‌سازی، Site Editor را باز کنید و الگوهای خانه، معرفی، گزارشات و نذورات آزمایشی را بازبینی کنید.
- قالب‌های ذخیره‌شدهٔ `wp_template` ممکن است از فایل قالب اولویت بالاتری داشته باشند؛ برای هر URL، `source=custom`/`theme` را ثبت و اثر آن را جداگانه مقایسه کنید.
- URLهای فعلی صفحه‌های معرفی و گزارشات را عوض نکنید. مسیر `donations-preview` فقط برای preview است.
- فعال‌سازی پوسته را فقط بعد از ذخیرهٔ تصویر قبل/بعد و پذیرش صفحات در staging انجام دهید.

**Rollback:** پوستهٔ `Gutentools Kids` قبلی را دوباره فعال کنید. اگر محتوای پایگاه‌داده یا global styles تغییر کرده، از backup بازیابی‌شده استفاده کنید؛ تغییر theme به‌تنهایی دادهٔ ذخیره‌شده را پاک نمی‌کند.

### ۳. فرم نذورات آزمایشی

- WooCommerce staging را فعال و واحد فروشگاه و وضعیت HPOS را ثبت کنید.
- `masjed-alhadi-donations-0.1.7.zip` را فقط روی staging نصب کنید؛ shortcode آن را فقط به برگهٔ آزمایشیِ غیرقابل‌دسترسی عمومی اضافه کنید.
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

اگر قالب یا افزونه در Site Editor خطای validation بدهد، checkout تغییر کند، راه‌های پرداخت موجود حذف شوند، callback ناخواسته اجرا شود یا rollback قطعی نباشد، همان مرحله را متوقف و backup را restore کنید.

## Gate جداگانهٔ Production

هیچ بسته‌ای تا تکمیل همهٔ موارد زیر به Production نرود:

1. پذیرش staging و restore drill ثبت‌شده.
2. تصمیم کتبی مسجد دربارهٔ مجازبودن دریافت هر نیت شرعی، متن، حساب مقصد و رسید.
3. قرارداد رسمی و جاری FanAva، sandbox پذیرنده، verify سروری، callback امضاشده، replay protection و idempotency.
4. تطبیق مبلغ/واحد با سفارش WooCommerce و آزمون HPOS روی نسخهٔ واقعی میزبان.
5. برنامهٔ انتشار زمان‌بندی‌شده، backup بلافاصله پیش از انتشار، مانیتورینگ، مالک rollback و آزمون پس از انتشار.

**وضعیت فعلی این gate:** `BLOCKED` — هیچ sandbox/قرارداد جاری یا مجوز نوشتنی staging در این اجرا تأیید نشده است.
