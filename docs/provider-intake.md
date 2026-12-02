# اطلاعات لازم برای فعال‌سازی provider واقعی

این فایل عمداً template است و نباید با secret واقعی در repository پر شود. مالک باید اطلاعات را از کانال امن تحویل دهد.

## اطلاعات عمومی

- نام رسمی provider:
- محیط موردنظر: `sandbox` / `production`
- واحد مبلغ مورد انتظار API: `IRR` / `IRT`
- دامنه‌های مجاز frontend و backend:

## مستندات فنی

- لینک یا نسخه‌ی مستندات رسمی API:
- endpoint ایجاد تراکنش:
- endpoint verify:
- callback URL و method:
- الگوریتم امضا و replay protection:
- timeout و retry policy:
- وضعیت‌ها و کدهای خطای provider:

## اطلاعات محرمانه

کلیدها، merchant id، terminal id و password فقط در secret manager/environment deployment ثبت شوند. در این repository، screenshot، issue، log یا frontend قرار نگیرند.

## Gate پذیرش

اتصال واقعی فقط بعد از بررسی مستندات، تنظیم sandbox، تست تراکنش کنترل‌شده، verify مستقل سمت سرور و تأیید مالک فعال شود.
