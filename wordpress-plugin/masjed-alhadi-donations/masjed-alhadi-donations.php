<?php
/**
 * Plugin Name: Masjed Alhadi Donations (Preview)
 * Description: Public read-only donation preview; pending WooCommerce orders are available only in explicitly enabled non-production environments.
 * Version: 0.1.16
 * Requires PHP: 7.4
 * Requires Plugins: woocommerce
 * Text Domain: masjed-alhadi-donations
 */

defined( 'ABSPATH' ) || exit;

final class Masjed_Alhadi_Donations {
	const VERSION = '0.1.16';
	const SHORTCODE = 'masjed_alhadi_donations';
	const AJAX_CREATE = 'masjed_alhadi_create_order';
	const AJAX_SIMULATE = 'masjed_alhadi_simulate_result';
	const MIN_TOMAN = 1000;
	const MAX_TOMAN = 100000000;

	private static $restricted = array( 'khums', 'radmazalem', 'aqiqah' );
	private static $intentions = array(
		'mosque-current' => 'هزینه های جاری مسجد',
		'mosque-ahlbayt' => 'مراسمات اهل بیت',
		'khums' => 'خمس',
		'fitr' => 'فطریه',
		'radmazalem' => 'ردمظالم',
		'mod-rozeh' => 'مد روزه',
		'sadaqa' => 'صدقه',
		'food-package' => 'بسته غذایی',
		'medical-aid' => 'کمکهای درمانی',
		'education-aid' => 'کمک هزینه تحصیلی',
		'orphans' => 'کمک به ایتام',
		'marriage-aid' => 'کمک هزینه ازدواج',
		'home-support' => 'تأمین و تعمیر لوازم منزل',
		'employment' => 'کمک به اشتغال',
		'monthly-sadaqa' => 'صدقه اول ماه',
		'bread' => 'نذر نان',
		'sheep' => 'ذبح گوسفند',
		'aqiqah' => 'عقیقه',
		'general' => 'نذرعام',
	);

	public static function boot() {
		add_shortcode( self::SHORTCODE, array( __CLASS__, 'render_shortcode' ) );
		add_action( 'wp_enqueue_scripts', array( __CLASS__, 'register_assets' ) );
		add_action( 'template_redirect', array( __CLASS__, 'local_preview_route' ), 0 );
		add_action( 'wp_ajax_' . self::AJAX_CREATE, array( __CLASS__, 'create_order' ) );
		add_action( 'wp_ajax_nopriv_' . self::AJAX_CREATE, array( __CLASS__, 'create_order' ) );
		add_action( 'wp_ajax_' . self::AJAX_SIMULATE, array( __CLASS__, 'simulate_result' ) );
		add_action( 'wp_ajax_nopriv_' . self::AJAX_SIMULATE, array( __CLASS__, 'simulate_result' ) );
		add_filter( 'plugin_action_links_' . plugin_basename( __FILE__ ), array( __CLASS__, 'action_links' ) );
	}

	public static function action_links( $links ) {
		$links[] = '<span>شورت‌کد: <code>[' . esc_html( self::SHORTCODE ) . ']</code></span>';
		return $links;
	}

	private static function mock_enabled() {
		return defined( 'MASJED_DONATION_ENABLE_MOCK' )
			&& true === MASJED_DONATION_ENABLE_MOCK
			&& function_exists( 'wp_get_environment_type' )
			&& 'production' !== wp_get_environment_type();
	}

	public static function register_assets() {
		$local_preview = isset( $_GET['masjed_donation_preview'] ) && '1' === sanitize_text_field( wp_unslash( $_GET['masjed_donation_preview'] ) );
		if ( ! is_singular() && ! $local_preview ) {
			return;
		}
		global $post;
		$has_shortcode = $post instanceof WP_Post && has_shortcode( $post->post_content, self::SHORTCODE );
		$preview_page  = is_page( 'donations-preview' );
		if ( ! $local_preview && ! $preview_page && ! $has_shortcode ) {
			return;
		}
		$base = plugin_dir_url( __FILE__ );
		wp_register_style( 'masjed-alhadi-donations', $base . 'assets/donations.css', array(), self::VERSION );
		wp_register_script( 'masjed-alhadi-donations', $base . 'assets/donations.js', array(), self::VERSION, true );
		wp_localize_script( 'masjed-alhadi-donations', 'MasjedDonation', array(
			'ajaxUrl' => admin_url( 'admin-ajax.php' ),
			'nonce' => wp_create_nonce( 'masjed_alhadi_donations' ),
			'minToman' => self::MIN_TOMAN,
			'maxToman' => self::MAX_TOMAN,
			'mockEnabled' => self::mock_enabled(),
			'currencyCode' => function_exists( 'get_woocommerce_currency' ) ? get_woocommerce_currency() : '',
			'locationsUrl' => $base . 'assets/iran-cities.json',
		) );
		wp_enqueue_style( 'masjed-alhadi-donations' );
		wp_enqueue_script( 'masjed-alhadi-donations' );
	}

	public static function local_preview_route() {
		if ( ! isset( $_GET['masjed_donation_preview'] ) || '1' !== sanitize_text_field( wp_unslash( $_GET['masjed_donation_preview'] ) ) ) {
			return;
		}
		if ( ! self::mock_enabled() || ! class_exists( 'WooCommerce' ) ) {
			status_header( 404 );
			exit;
		}
		self::register_assets();
		wp_enqueue_style( 'masjed-alhadi-donations' );
		wp_enqueue_script( 'masjed-alhadi-donations' );
		nocache_headers();
		header( 'Content-Type: text/html; charset=' . get_bloginfo( 'charset' ) );
		echo '<!doctype html><html lang="fa" dir="rtl"><head><meta charset="' . esc_attr( get_bloginfo( 'charset' ) ) . '"><meta name="viewport" content="width=device-width, initial-scale=1"><title>پیش‌نمایش آزمایشی وجوهات مسجد الهادی</title>';
		wp_head();
		echo '</head><body style="margin:0;padding:32px 18px;background:#f6f1e7"><main>' . do_shortcode( '[' . self::SHORTCODE . ']' ) . '</main>';
		wp_footer();
		echo '</body></html>';
		exit;
	}

	public static function render_shortcode( $atts = array() ) {
		$atts = shortcode_atts( array( 'preview' => 'no' ), $atts, self::SHORTCODE );
		$preview_only = ! self::mock_enabled();
		$preview_requested = 'yes' === $atts['preview'];
		if ( ! class_exists( 'WooCommerce' ) ) {
			return '<div class="mad-notice" role="status">برای نمایش فرم، WooCommerce باید فعال باشد.</div>';
		}
		if ( $preview_only && ! $preview_requested ) {
			return '<div class="mad-notice" role="status">مسیر پرداخت این صفحه هنوز برای محیط آزمایشی فعال نشده است.</div>';
		}
		wp_enqueue_style( 'masjed-alhadi-donations' );
		wp_enqueue_script( 'masjed-alhadi-donations' );
		$groups = array(
			'کمک به مسجد' => array( 'mosque-current', 'mosque-ahlbayt' ),
			'وجوهات شرعی' => array( 'khums', 'fitr', 'radmazalem', 'mod-rozeh' ),
			'کمک به نیازمندان' => array( 'sadaqa', 'food-package', 'medical-aid', 'education-aid', 'orphans', 'marriage-aid', 'home-support', 'employment' ),
			'صدقه اول ماه' => array( 'monthly-sadaqa' ),
			'نذر نان' => array( 'bread' ),
			'قربانی' => array( 'sheep', 'aqiqah' ),
			'نذرعام' => array( 'general' ),
		);
		$group_images = array(
			1 => 'mosque.webp',
			2 => 'religious.webp',
			3 => 'aid.webp',
			4 => 'monthly.webp',
			5 => 'bread.webp',
			6 => 'sacrifice.webp',
			7 => 'general.webp',
		);
		ob_start();
		?>
		<section class="mad-root<?php echo $preview_only ? ' mad-root--preview' : ''; ?>" dir="rtl" aria-labelledby="mad-title">
			<header class="mad-heading">
				<p class="mad-eyebrow"><?php echo $preview_only ? 'پیش‌نمایش طراحی نذورات مسجد الهادی' : 'درگاه آزمایشی مسجد الهادی'; ?></p>
				<h2 id="mad-title">نیت‌های خیر خود را انتخاب کنید</h2>
				<p>می‌توانید چند نیت را برگزینید. مبلغ هر نیت در گام بعد جداگانه وارد می‌شود.</p>
				<?php if ( $preview_only ) : ?><p class="mad-notice" role="status">این صفحه فقط برای بررسی طراحی و نیت‌هاست. ثبت سفارش و پرداخت در سایت زنده فعلاً غیرفعال است.</p><?php endif; ?>
			</header>
			<ol class="mad-step-indicator" aria-label="مراحل نذر">
				<li data-step-indicator="intents" aria-current="step"><span>۱</span> انتخاب نیت</li>
				<li data-step-indicator="details"><span>۲</span> مبلغ و مرور</li>
			</ol>
			<div class="mad-step mad-step--intents" data-step="intents">
			<div class="mad-groups">
		<?php $group_index = 0; foreach ( $groups as $group_title => $codes ) : $group_index++; ?>
				<fieldset class="mad-group mad-group--<?php echo (int) $group_index; ?>">
					<legend><?php echo esc_html( $group_title ); ?></legend>
					<div class="mad-card-art" aria-hidden="true"><img src="<?php echo esc_url( plugin_dir_url( __FILE__ ) . 'assets/cards/' . $group_images[ $group_index ] ); ?>" alt="" width="960" height="960" loading="lazy" decoding="async"></div>
					<div class="mad-options">
					<?php foreach ( $codes as $code ) :
						$is_restricted = in_array( $code, self::$restricted, true );
						$label = self::$intentions[ $code ];
					?>
						<label class="mad-option<?php echo $is_restricted ? ' is-restricted' : ''; ?>">
							<input type="checkbox" value="<?php echo esc_attr( $code ); ?>" <?php disabled( $is_restricted ); ?> aria-describedby="<?php echo $is_restricted ? 'mad-restricted-' . esc_attr( $code ) : ''; ?>">
							<span><?php echo esc_html( $label ); ?></span>
							<?php if ( $is_restricted ) : ?><small id="mad-restricted-<?php echo esc_attr( $code ); ?>">نیازمند تأیید مسجد</small><?php endif; ?>
						</label>
					<?php endforeach; ?>
					</div>
				</fieldset>
			<?php endforeach; ?>
			</div>
			<p class="mad-selection-count" role="status" aria-live="polite">هنوز نیتی انتخاب نشده است.</p>
			<button class="mad-continue" type="button" disabled>ادامه برای تعیین مبلغ</button>
			<p class="mad-step-hint">مبلغ در این مرحله نمایش داده نمی‌شود؛ پس از انتخاب نیت، برای ادامه دکمه را بزنید.</p>
			</div>
			<div class="mad-step mad-step--details" data-step="details" hidden>
				<h3 class="mad-step-title" tabindex="-1">مبلغ نیت‌ها و مرور نهایی</h3>
			<div class="mad-selected" hidden>
				<h3>نیت‌های انتخاب‌شده</h3>
				<div class="mad-amounts"></div>
				<p class="mad-total">جمع کل: <strong>—</strong></p>
			</div>
			<fieldset class="mad-locations">
				<legend>استان و شهر <span>(اختیاری)</span></legend>
				<div class="mad-location-grid">
					<label>استان<select class="mad-province"><option value="">انتخاب استان</option></select></label>
					<label>شهر<select class="mad-city" disabled><option value="">ابتدا استان را انتخاب کنید</option></select></label>
				</div>
				<p class="mad-location-status" role="status">فهرست شهرها از دادهٔ محلی بارگذاری می‌شود.</p>
			</fieldset>
			<fieldset class="mad-donor">
				<legend>مشخصات اهداکننده <span>(همه موارد اختیاری)</span></legend>
				<div class="mad-donor-grid">
					<label>نام<input class="mad-donor-first-name" type="text" name="donor_first_name" maxlength="80" autocomplete="given-name" placeholder="نام شما"></label>
					<label>نام خانوادگی<input class="mad-donor-last-name" type="text" name="donor_last_name" maxlength="80" autocomplete="family-name" placeholder="نام خانوادگی شما"></label>
					<label class="mad-donor-phone-field">تلفن همراه<input class="mad-donor-phone" type="tel" name="donor_phone" inputmode="tel" maxlength="20" autocomplete="tel-national" dir="ltr" placeholder="۰۹۱۲۱۲۳۴۵۶۷" aria-describedby="mad-donor-phone-hint"></label>
				</div>
				<p class="mad-donor-hint" id="mad-donor-phone-hint">واردکردن این اطلاعات اختیاری است. شمارهٔ همراه، در صورت ثبت، برای پیگیری همین سفارش نگهداری می‌شود.</p>
			</fieldset>
			<p class="mad-error" role="alert" hidden></p>
			<div class="mad-step-actions">
				<button class="mad-back" type="button">بازگشت به انتخاب نیت</button>
				<button class="mad-submit" type="button" disabled><?php echo $preview_only ? 'پرداخت پس از اتصال درگاه فعال می‌شود' : 'ثبت سفارش آزمایشی'; ?></button>
			</div>
			<p class="mad-privacy"><?php echo $preview_only ? 'در پیش‌نمایش، اطلاعات اختیاری این فرم ارسال یا ذخیره نمی‌شود و سفارشی ثبت نمی‌شود.' : 'در آزمایش محلی، مشخصات اختیاری واردشده به سفارش آزمایشی پیوست می‌شود. اطلاعات کارت دریافت نمی‌شود و پرداخت بانکی انجام نمی‌شود.'; ?></p>
			<section class="mad-result" aria-live="polite" hidden>
				<h3>سفارش آزمایشی ثبت شد</h3>
				<p class="mad-receipt"></p>
				<div class="mad-outcomes">
					<button type="button" data-outcome="success">شبیه‌سازی بازگشت موفق</button>
					<button type="button" data-outcome="failure">شبیه‌سازی بازگشت ناموفق</button>
					<button type="button" data-outcome="canceled">شبیه‌سازی لغو</button>
					<button type="button" data-outcome="unknown">شبیه‌سازی وضعیت نامشخص</button>
				</div>
				<p class="mad-outcome-message"></p>
				<p class="mad-ledger-note">در همهٔ حالت‌ها، سفارش WooCommerce پرداخت‌شده ثبت نمی‌شود؛ نتیجهٔ شبیه‌سازی سند پرداخت بانکی نیست.</p>
				<button class="mad-new-attempt" type="button">شروع نذر جدید</button>
			</section>
			</div>
		</section>
		<?php
		return ob_get_clean();
	}

	private static function send_error( $message, $status = 400 ) {
		wp_send_json_error( array( 'message' => $message ), $status );
	}

	private static function rate_limit() {
		$remote = isset( $_SERVER['REMOTE_ADDR'] ) ? sanitize_text_field( wp_unslash( $_SERVER['REMOTE_ADDR'] ) ) : 'unknown';
		$identity = hash_hmac( 'sha256', $remote, wp_salt( 'auth' ) );
		$key = 'mad_rate_' . substr( $identity, 0, 40 );
		$count = (int) get_transient( $key );
		if ( $count >= 12 ) {
			return false;
		}
		set_transient( $key, $count + 1, HOUR_IN_SECONDS );
		return true;
	}

	private static function normalize_digits( $value ) {
		$persian = array( '۰', '۱', '۲', '۳', '۴', '۵', '۶', '۷', '۸', '۹' );
		$arabic = array( '٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩' );
		return strtr( (string) $value, array_combine( $persian, range( 0, 9 ) ) + array_combine( $arabic, range( 0, 9 ) ) );
	}

	private static function parse_items( $raw ) {
		if ( ! is_string( $raw ) || strlen( $raw ) > 10000 ) {
			return new WP_Error( 'invalid_items', 'فهرست نیت‌ها معتبر نیست.' );
		}
		$rows = json_decode( wp_unslash( $raw ), true );
		if ( ! is_array( $rows ) || count( $rows ) < 1 || count( $rows ) > count( self::$intentions ) ) {
			return new WP_Error( 'invalid_items', 'دست‌کم یک نیت مجاز انتخاب کنید.' );
		}
		$items = array();
		$seen = array();
		foreach ( $rows as $row ) {
			if ( ! is_array( $row ) || ! isset( $row['code'], $row['amount'] ) || ! is_string( $row['code'] ) || ! is_scalar( $row['amount'] ) ) {
				return new WP_Error( 'invalid_item', 'اطلاعات یک نیت کامل نیست.' );
			}
			$code = sanitize_key( $row['code'] );
			if ( ! isset( self::$intentions[ $code ] ) || in_array( $code, self::$restricted, true ) || isset( $seen[ $code ] ) ) {
				return new WP_Error( 'invalid_intent', 'یکی از نیت‌ها برای پرداخت آزمایشی مجاز نیست.' );
			}
			$amount_raw = self::normalize_digits( $row['amount'] );
			if ( ! preg_match( '/^[0-9,٬\s]+$/u', $amount_raw ) ) {
				return new WP_Error( 'invalid_amount', 'مبلغ هر نیت باید عدد صحیح باشد.' );
			}
			$amount_text = preg_replace( '/[,٬\s]/u', '', $amount_raw );
			if ( '' === $amount_text || strlen( $amount_text ) > 12 ) {
				return new WP_Error( 'invalid_amount', 'مبلغ هر نیت باید عدد صحیح باشد.' );
			}
			$amount = (int) $amount_text;
			if ( $amount < self::MIN_TOMAN || $amount > self::MAX_TOMAN ) {
				return new WP_Error( 'invalid_amount', 'مبلغ خارج از بازهٔ آزمایشی مجاز است.' );
			}
			$items[] = array( 'code' => $code, 'title' => self::$intentions[ $code ], 'amount_toman' => $amount );
			$seen[ $code ] = true;
		}
		$total_toman = array_sum( array_column( $items, 'amount_toman' ) );
		if ( $total_toman < self::MIN_TOMAN || $total_toman > self::MAX_TOMAN ) {
			return new WP_Error( 'invalid_total', 'جمع کل از بازهٔ آزمایشی مجاز خارج است.' );
		}
		return array( 'items' => $items, 'total_toman' => $total_toman );
	}

	private static function parse_location() {
		$raw_province = isset( $_POST['province_id'] ) ? wp_unslash( $_POST['province_id'] ) : '';
		$raw_city = isset( $_POST['city_id'] ) ? wp_unslash( $_POST['city_id'] ) : '';
		if ( ! is_scalar( $raw_province ) || ! is_scalar( $raw_city ) ) {
			return new WP_Error( 'invalid_location', 'استان و شهر انتخاب‌شده معتبر نیست.' );
		}
		$province_id = '' === (string) $raw_province ? 0 : absint( $raw_province );
		$city_id = '' === (string) $raw_city ? 0 : absint( $raw_city );
		if ( ( 0 === $province_id ) !== ( 0 === $city_id ) ) {
			return new WP_Error( 'incomplete_location', 'استان و شهر را با هم انتخاب کنید یا هر دو را خالی بگذارید.' );
		}
		if ( 0 === $province_id ) {
			return array();
		}
		$path = plugin_dir_path( __FILE__ ) . 'assets/iran-cities.json';
		$json = is_readable( $path ) ? file_get_contents( $path ) : false;
		$data = is_string( $json ) ? json_decode( $json, true ) : null;
		if ( ! is_array( $data ) || empty( $data['provinces'] ) || count( $data['provinces'] ) !== 31 ) {
			return new WP_Error( 'location_data_unavailable', 'فهرست محلی استان‌ها در دسترس نیست.' );
		}
		foreach ( $data['provinces'] as $province ) {
			if ( (int) $province['id'] !== $province_id ) {
				continue;
			}
			foreach ( $province['cities'] as $city ) {
				if ( (int) $city['id'] === $city_id ) {
					return array( 'province_id' => $province_id, 'province' => $province['name'], 'city_id' => $city_id, 'city' => $city['name'] );
				}
			}
		}
		return new WP_Error( 'invalid_location', 'شهر انتخاب‌شده متعلق به این استان نیست.' );
	}

	private static function parse_donor_details() {
		$fields = array(
			'first_name' => 'donor_first_name',
			'last_name' => 'donor_last_name',
		);
		$details = array();
		foreach ( $fields as $key => $field ) {
			$raw = isset( $_POST[ $field ] ) ? wp_unslash( $_POST[ $field ] ) : '';
			if ( ! is_scalar( $raw ) ) {
				return new WP_Error( 'invalid_donor_name', 'نام و نام خانوادگی را به‌صورت متن وارد کنید.' );
			}
			$value = trim( sanitize_text_field( (string) $raw ) );
			preg_match_all( '/./us', $value, $characters );
			if ( count( $characters[0] ) > 80 ) {
				return new WP_Error( 'donor_name_too_long', 'نام و نام خانوادگی حداکثر ۸۰ نویسه باشد.' );
			}
			$details[ $key ] = $value;
		}
		$raw_phone = isset( $_POST['donor_phone'] ) ? wp_unslash( $_POST['donor_phone'] ) : '';
		if ( ! is_scalar( $raw_phone ) ) {
			return new WP_Error( 'invalid_donor_phone', 'شمارهٔ تلفن همراه معتبر نیست.' );
		}
		$phone = self::normalize_digits( trim( (string) $raw_phone ) );
		$phone = preg_replace( '/[\s\-()]/u', '', $phone );
		if ( '' !== $phone ) {
			if ( 0 === strpos( $phone, '+98' ) ) {
				$phone = '0' . substr( $phone, 3 );
			} elseif ( 0 === strpos( $phone, '0098' ) ) {
				$phone = '0' . substr( $phone, 4 );
			} elseif ( 0 === strpos( $phone, '98' ) && 12 === strlen( $phone ) ) {
				$phone = '0' . substr( $phone, 2 );
			} elseif ( 10 === strlen( $phone ) && '9' === substr( $phone, 0, 1 ) ) {
				$phone = '0' . $phone;
			}
			if ( ! preg_match( '/^09[0-9]{9}$/', $phone ) ) {
				return new WP_Error( 'invalid_donor_phone', 'شمارهٔ همراه را به‌صورت ۰۹xxxxxxxxx وارد کنید.' );
			}
		}
		$details['phone'] = $phone;
		return $details;
	}

	private static function amount_in_store_unit( $toman ) {
		$currency = function_exists( 'get_woocommerce_currency' ) ? get_woocommerce_currency() : '';
		if ( 'IRT' === $currency ) {
			return (float) $toman;
		}
		if ( 'IRR' === $currency ) {
			return (float) $toman * 10;
		}
		return new WP_Error( 'unsupported_store_currency', 'واحد فروشگاه آزمایشی باید IRT یا IRR باشد؛ مبلغ ثبت نشد.' );
	}

	public static function create_order() {
		check_ajax_referer( 'masjed_alhadi_donations', 'nonce' );
		if ( ! self::mock_enabled() || ! class_exists( 'WooCommerce' ) ) {
			self::send_error( 'این مسیر فقط در محیط آزمایشی فعال است.', 403 );
		}
		if ( ! self::rate_limit() ) {
			self::send_error( 'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.', 429 );
		}
		$raw_items = isset( $_POST['items'] ) ? wp_unslash( $_POST['items'] ) : '';
		$parsed = self::parse_items( is_string( $raw_items ) ? $raw_items : '' );
		if ( is_wp_error( $parsed ) ) {
			self::send_error( $parsed->get_error_message(), 422 );
		}
		$location = self::parse_location();
		if ( is_wp_error( $location ) ) {
			self::send_error( $location->get_error_message(), 422 );
		}
		$donor = self::parse_donor_details();
		if ( is_wp_error( $donor ) ) {
			self::send_error( $donor->get_error_message(), 422 );
		}
		$store_total = self::amount_in_store_unit( $parsed['total_toman'] );
		if ( is_wp_error( $store_total ) ) {
			self::send_error( $store_total->get_error_message(), 422 );
		}
		$raw_key = isset( $_POST['idempotency_key'] ) ? wp_unslash( $_POST['idempotency_key'] ) : '';
		$key = is_string( $raw_key ) ? sanitize_text_field( $raw_key ) : '';
		if ( ! preg_match( '/^[a-f0-9-]{36}$/i', $key ) ) {
			self::send_error( 'شناسهٔ تلاش معتبر نیست.', 422 );
		}
		$fingerprint = hash( 'sha256', wp_json_encode( $parsed['items'] ) . '|' . wp_json_encode( $location ) . '|' . wp_json_encode( $donor ) . '|' . get_woocommerce_currency() );
		$option = 'mad_order_' . hash( 'sha256', $key );
		$existing = get_option( $option );
		if ( is_array( $existing ) && isset( $existing['expires'] ) && time() > (int) $existing['expires'] ) {
			delete_option( $option );
			$existing = false;
		}
		if ( is_array( $existing ) ) {
			if ( ! hash_equals( (string) $existing['fingerprint'], $fingerprint ) ) {
				self::send_error( 'شناسهٔ تلاش قبلاً برای نیت‌ها یا مبلغ دیگری استفاده شده است.', 409 );
			}
			$order = ! empty( $existing['order_id'] ) ? wc_get_order( (int) $existing['order_id'] ) : false;
			if ( $order ) {
				wp_send_json_success( self::order_response( $order, true ) );
			}
			self::send_error( 'ساخت سفارش قبلی هنوز در حال بررسی است؛ دوباره تلاش نکنید.', 409 );
		}
		$record = array( 'fingerprint' => $fingerprint, 'order_id' => 0, 'expires' => time() + DAY_IN_SECONDS );
		if ( ! add_option( $option, $record, '', false ) ) {
			self::send_error( 'این تلاش هم‌زمان در حال پردازش است.', 409 );
		}
		try {
			$order = wc_create_order( array( 'status' => 'pending' ) );
			if ( is_wp_error( $order ) ) {
				throw new RuntimeException( $order->get_error_message() );
			}
			$fee = new WC_Order_Item_Fee();
			$fee->set_name( 'نذر و وجوهات مسجد الهادی' );
			$fee->set_amount( $store_total );
			$fee->set_total( $store_total );
			$fee->set_tax_status( 'none' );
			foreach ( $parsed['items'] as $entry ) {
				$fee->add_meta_data( 'نیت: ' . $entry['title'], number_format_i18n( $entry['amount_toman'] ) . ' تومان', true );
			}
			$order->add_item( $fee );
			$order->update_meta_data( '_mad_donation_mock', 'yes' );
			$order->update_meta_data( '_mad_donation_currency_unit', 'IRT' === get_woocommerce_currency() ? 'toman' : 'rial' );
			$order->update_meta_data( '_mad_donation_items', wp_json_encode( $parsed['items'], JSON_UNESCAPED_UNICODE ) );
			$order->update_meta_data( '_mad_donation_total_toman', (string) $parsed['total_toman'] );
			$order->update_meta_data( '_mad_donation_location', wp_json_encode( $location, JSON_UNESCAPED_UNICODE ) );
			if ( '' !== $donor['first_name'] ) {
				$order->set_billing_first_name( $donor['first_name'] );
			}
			if ( '' !== $donor['last_name'] ) {
				$order->set_billing_last_name( $donor['last_name'] );
			}
			if ( '' !== $donor['phone'] ) {
				$order->set_billing_phone( $donor['phone'] );
			}
			$order->set_currency( get_woocommerce_currency() );
			$order->calculate_totals( false );
			$order->save();
			$order->add_order_note( 'سفارش ساخته‌شده در شبیه‌ساز محلی مسجد الهادی؛ هیچ درخواست بانکی ارسال نشده است.' );
			$record['order_id'] = $order->get_id();
			update_option( $option, $record, false );
			wp_send_json_success( self::order_response( $order, false ) );
		} catch ( Throwable $error ) {
			delete_option( $option );
			self::send_error( 'ثبت سفارش آزمایشی انجام نشد. پرداختی انجام نشده است.', 500 );
		}
	}

	private static function order_response( $order, $replayed ) {
		return array(
			'order_id' => $order->get_id(),
			'order_number' => $order->get_order_number(),
			'order_key' => $order->get_order_key(),
			'status' => $order->get_status(),
			'total_toman' => (int) $order->get_meta( '_mad_donation_total_toman', true ),
			'items' => json_decode( (string) $order->get_meta( '_mad_donation_items', true ), true ) ?: array(),
			'mock_outcome' => (string) $order->get_meta( '_mad_donation_mock_outcome', true ),
			'mock' => true,
			'replayed' => (bool) $replayed,
		);
	}

	public static function simulate_result() {
		check_ajax_referer( 'masjed_alhadi_donations', 'nonce' );
		if ( ! self::mock_enabled() || ! class_exists( 'WooCommerce' ) ) {
			self::send_error( 'شبیه‌سازی فقط در محیط توسعه یا آزمایش مجاز است.', 403 );
		}
		$raw_id = isset( $_POST['order_id'] ) ? wp_unslash( $_POST['order_id'] ) : '';
		$raw_order_key = isset( $_POST['order_key'] ) ? wp_unslash( $_POST['order_key'] ) : '';
		$raw_outcome = isset( $_POST['outcome'] ) ? wp_unslash( $_POST['outcome'] ) : '';
		$order_id = is_scalar( $raw_id ) ? absint( $raw_id ) : 0;
		$order_key = is_string( $raw_order_key ) ? wc_clean( $raw_order_key ) : '';
		$outcome = is_string( $raw_outcome ) ? sanitize_key( $raw_outcome ) : '';
		$allowed = array( 'success', 'failure', 'canceled', 'unknown' );
		$order = wc_get_order( $order_id );
		if ( ! $order || 'yes' !== $order->get_meta( '_mad_donation_mock', true ) || ! hash_equals( (string) $order->get_order_key(), $order_key ) || ! in_array( $outcome, $allowed, true ) ) {
			self::send_error( 'سفارش آزمایشی پیدا نشد یا نتیجه معتبر نیست.', 404 );
		}
		$previous = (string) $order->get_meta( '_mad_donation_mock_outcome', true );
		if ( '' === $previous ) {
			$order->update_meta_data( '_mad_donation_mock_outcome', $outcome );
			$order->add_order_note( 'نتیجهٔ شبیه‌سازی: ' . $outcome . '؛ وضعیت مالی سفارش تغییر نکرد و پرداخت بانکی تأیید نشد.' );
			$order->save();
			$previous = $outcome;
		}
		wp_send_json_success( array(
			'order_id' => $order->get_id(),
			'order_status' => $order->get_status(),
			'mock_outcome' => $previous,
			'paid' => $order->is_paid(),
			'mock' => true,
		) );
	}
}

Masjed_Alhadi_Donations::boot();
