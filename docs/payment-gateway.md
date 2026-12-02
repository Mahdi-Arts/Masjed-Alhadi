# Payment adapter contract

The static frontend must call a server-side adapter; it must never contain merchant secrets or card data.

For a future WooCommerce gateway, follow the official [Payment Gateway API](https://developer.woocommerce.com/docs/features/payments/payment-gateway-api) and [HPOS compatibility recipe](https://developer.woocommerce.com/docs/features/orders/high-performance-order-storage/recipe-book). Persist an order before redirecting, verify callbacks with the provider before calling `payment_complete()`, and declare HPOS compatibility only after testing against the site's actual storage mode.

- `POST /api/payments/initiate`: accept unique item rows `{code, amount}` in rials, reject non-payable intentions and unsafe amounts, recompute the total server-side, accept an idempotency key and return `transaction_id`, `status`, and an explicit `mock` marker. Reusing the key with a different payload returns `409`.
- `GET|POST /api/payments/callback`: validate provider signature, prevent replay, then transition the transaction.
- `POST /api/payments/verify`: verify the provider reference server-side and return the final status.
- `GET /api/payments/status/{transaction_id}`: return only the minimum safe status.

The static mock API validates selected province/city pairs against the bundled local catalog; an unavailable catalog fails closed when a location is submitted. This validation is specific to the local mock and is not evidence that an external provider, WooCommerce gateway, or live callback has been integrated.

Allowed statuses: `created`, `pending`, `paid`, `failed`, `canceled`, `unknown`.

Secrets belong in environment variables. Never log card data. The local `MockProvider` is process-memory only and is not an order ledger. The static page uses it automatically only on `localhost` and `127.0.0.1`, where it expects the mock API on port `8787`; it never contacts a banking service. The UI can request mock success, failure, cancellation, and unknown outcomes. Callback signature and replay handling remain limited mock behavior. Do not add a real provider until the current merchant contract, sandbox endpoint/credentials, approved purposes, WooCommerce integration path, and owner release approval are verified.

## شواهد جدید قرارداد و افزونهٔ نمونه — ۲ دسامبر ۲۰۲۶

PDF دریافتی `1/4` (جدول بازنگری تا ۱۳۹۹/۰۸/۲۸) جریان REST توکن‌محور `GenerateTokenWithNoSign`، صفحهٔ پرداخت، `inquiryMerchantToken`، `verifyMerchantTrans` و `reverseMerchantTrans` را شرح می‌دهد. ZIP افزونهٔ FanAva نسخهٔ ۵٫۵ اما بر پایهٔ SOAP/JAX و وابسته به `Persian_Woocommerce_Gateways` است و با قرارداد REST یکی نیست؛ توضیح بسته استفادهٔ تجاری و منع کپی را ذکر می‌کند، بنابراین کد آن وارد محصول مسجد نمی‌شود. نسخهٔ روز قرارداد، واحد مبلغ REST و sandbox پذیره هنوز تأیید نشده‌اند. برای جزئیات فنی و مسیر اقدام، [بررسی پیوست‌های FanAva و پیام اینماد](fanava-enamad-review.md) را ببینید.
