# WordPress integration plan

## Current observed site

The current public `/پرداخت-وجوهات/` page renders one WooCommerce product at a fixed amount. The WordPress plugin `FanAva Donation Gateway` is separately active and documents its own `[fanava_donation_form]` shortcode. An earlier WooCommerce payment-methods screen showed Zibal active; later REST observations differed. See [the read-only WordPress audit](wordpress-audit.md) and [the latest settings review](live-settings-review.md).

**Read-only state (2026-12-02):** WooCommerce assigns page `17` («پرداخت وجوهات») as the shop archive, cart `339`, checkout `340`, and account `341`. This explains why the public `/پرداخت-وجوهات/` URL renders the fixed-price product archive even though page 17's stored block content contains FanAva shortcode markup. HPOS is enabled (`woocommerce_custom_orders_table_enabled=yes`). An earlier gateway REST response showed all four listed methods disabled; a later read showed BACS enabled and cheque, COD, Zibal disabled. FanAva was absent in both. The separate public `/پرداخت-2/` form renders the custom FanAva shortcode. A subsequent read-only source inspection established that its handler stores payments in a custom table and is not a WooCommerce gateway; no completed transaction was verified. These observations do not establish compatibility of every active plugin with HPOS.

**Verified page URLs (2026-12-02):** core REST returned page `18` («آشنایی با موسسه خیریه») at `/آشنایی-با-موسسه-خیریه/` and page `19` («گزارش تصویری») at `/گزارشات/`. The preview theme initially targeted `/about/` and `/gallery/`, which do not match these public URLs. Version `0.1.3` now includes slug-specific block templates for the existing Persian slugs and updates internal links. This is a local package correction; live WordPress and its page slugs were not changed. Before applying the package to the active site, check whether database-stored `wp_template` records override the theme files and test the active `Gutentools Kids` setup in staging.

The repository's `index.html` prototype and `api_server.py` MockProvider are not installed on the live WordPress site and are not an order ledger. The local WordPress Playground contains the standalone donation UI/Mock plugin, but it is not a clone of the live site's content/settings and is not an approved staging environment. Do not treat either as production-ready integration.

## Required implementation shape

1. Package the donation form in a small standalone WordPress plugin, independent of the active theme. Keep its default state non-payment and test-only until a staging environment is identified.
2. Keep the approved intention catalog and amounts server-validated. Create a WooCommerce order through the WooCommerce order APIs, with each selected intention and amount retained in line-item/order metadata. The order total must be recomputed server-side.
3. Use a Mock gateway only in a local or staging environment guarded by an explicit environment setting; never register it as an enabled method on the live site.
4. For a real provider, create the pending order before redirecting, verify the callback/reference and exact amount server-side, then call `payment_complete()` only on a verified success. Repeated callbacks and return visits must be idempotent.
5. Test against the site's actual HPOS mode and use WooCommerce CRUD/order APIs rather than direct order-table SQL. Declare HPOS compatibility only after runtime tests pass.
6. Load frontend assets locally within a namespaced wrapper. Do not expose merchant credentials, card data, provider tokens, or private endpoints to JavaScript. Apply HTTPS, restrictive CORS, rate limits, and callback replay protection at the server boundary.

## Environment and release gate

The observed admin session was the live site. No separate staging URL or restorable staging copy is available. PHP/WP-CLI are not installed locally; the local WordPress Playground does prove UI and pending-order behavior in its isolated test database, but not behavior on the live host. Live HPOS configuration is confirmed by WooCommerce REST, while plugin compatibility and full live order persistence are not yet runtime-verified.

Before a theme, checkout or payment release: obtain staging access; create and verify a restorable database and files backup; confirm checkout mode and test-email/SMS settings; validate the release with fake data; and capture the requested responsive screenshots. The separate owner-authorized installation of WPVibe on production is recorded above; it did not deploy this repository's theme or payment code.

## Fresh theme and route findings (2026-12-02 03:36 UTC)

Core REST confirms the active theme is the block theme `Gutentools Kids 1.1` (`gutentools-kids`, parent `gutentools`), with `show_on_front=posts` and no static front-page assignment. The saved `gutentools-kids//front-page` and `404` records have `source=custom` and `has_theme_file=true`; the saved global styles post has empty `settings` and `styles`. The custom front-page record contains Poppins font-family selections, inline weights, and red block styling. A child-theme file preview alone cannot prove these database templates will use the new design.

Page `17` is the WooCommerce shop page. Its REST-rendered stored block content contains duplicated FanAva form markup and a product link, while the previously observed public URL resolves to the fixed-price product archive. Do not treat the stored content as proof of the active visitor checkout. Page `18` includes numerical charity claims that require owner confirmation before reuse; page `19` gallery images have empty alt text in the REST-rendered markup.

Historical note: a WPVibe draft-theme request returned REST 404 before the plugin was installed. On 2026-12-02, the owner authorized installation of official Vibe AI `1.24.3`; subsequent `site_info`, read-only WP-CLI and `list_files` requests succeeded. `get_preview_url` reported no draft theme exists. No theme/page/payment settings were changed. Publishing still requires separate staging, verified backup/restore, preview and owner-acceptance gates above.

The separate WordPress connector's read-only `wpcom_user_sites` query for `m-hadi.ir` returned zero accessible sites. It cannot provide an alternate preview/editor connection for this domain at the moment.

## به‌روزرسانی شواهد قرارداد FanAva — ۲ دسامبر ۲۰۲۶

یک PDF فنی با نسخهٔ `1/4` و تاریخ بازنگری نهایی ۱۳۹۹/۰۸/۲۸ و نیز ZIP افزونهٔ ووکامرس FanAva نسخهٔ `5.5` برای بررسی دریافت شد. اولی REST توکن‌محور و دومی SOAP/JAX مبتنی بر افزونهٔ تجاری ووکامرس فارسی است؛ این‌ها قراردادهای متفاوت‌اند و هیچ‌کدام به‌تنهایی قرارداد فعال پذیرندهٔ `m-hadi.ir` یا sandbox را اثبات نمی‌کنند. در سایت زنده تغییری انجام نشده است. گزارش تطبیق، ریسک‌ها و مراحل پیشنهادی در [بررسی پیوست‌های FanAva و پیام اینماد](fanava-enamad-review.md) ثبت شده است.
