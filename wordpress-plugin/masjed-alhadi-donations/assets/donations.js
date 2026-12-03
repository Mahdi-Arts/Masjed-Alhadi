(function () {
	'use strict';
	const root = document.querySelector('.mad-root');
	if (!root || !window.MasjedDonation) return;

	const boxes = Array.from(root.querySelectorAll('.mad-option input:not(:disabled)'));
	const intentStep = root.querySelector('[data-step="intents"]');
	const detailsStep = root.querySelector('[data-step="details"]');
	const continueButton = root.querySelector('.mad-continue');
	const backButton = root.querySelector('.mad-back');
	const stepTitle = root.querySelector('.mad-step-title');
	const selectionCount = root.querySelector('.mad-selection-count');
	const selected = root.querySelector('.mad-selected');
	const amountList = root.querySelector('.mad-amounts');
	const totalNode = root.querySelector('.mad-total strong');
	const submit = root.querySelector('.mad-submit');
	const error = root.querySelector('.mad-error');
	const result = root.querySelector('.mad-result');
	const receipt = root.querySelector('.mad-receipt');
	const outcomeMessage = root.querySelector('.mad-outcome-message');
	const provinceSelect = root.querySelector('.mad-province');
	const citySelect = root.querySelector('.mad-city');
	const locationStatus = root.querySelector('.mad-location-status');
	const donorFields = {
		firstName: root.querySelector('.mad-donor-first-name'),
		lastName: root.querySelector('.mad-donor-last-name'),
		phone: root.querySelector('.mad-donor-phone'),
	};
	const newAttemptButton = root.querySelector('.mad-new-attempt');
	const attemptStorageKey = 'madDonationAttemptV1';
	let order = null;
	let outcomeRecorded = false;
	let stableKey = '';
	let stableFingerprint = '';
	const outcomeLabels = {
		success: 'بازگشت موفق شبیه‌سازی شد؛ سفارش همچنان پرداخت‌نشده است.',
		failure: 'بازگشت ناموفق شبیه‌سازی شد؛ سفارش همچنان پرداخت‌نشده است.',
		canceled: 'لغو شبیه‌سازی شد؛ سفارش همچنان پرداخت‌نشده است.',
		unknown: 'وضعیت نامشخص شبیه‌سازی شد؛ سفارش در انتظار بررسی است.',
	};

	const faDigits = '۰۱۲۳۴۵۶۷۸۹';
	const normalize = value => String(value || '').replace(/[۰-۹]/g, digit => faDigits.indexOf(digit)).replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
	const format = value => new Intl.NumberFormat('fa-IR').format(value);
	const escapeText = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
	const nameFor = checkbox => checkbox.closest('.mad-option').querySelector('span').textContent.trim();

	function collectRows() {
		return Array.from(amountList.querySelectorAll('input[data-code]')).map(input => ({
			code: input.dataset.code,
			amount: Number(normalize(input.value).replace(/[٬,\s]/g, '') || 0),
		}));
	}

	function setError(message) {
		error.textContent = message || '';
		error.hidden = !message;
	}

	function invalidateOrder() {
		order = null;
		outcomeRecorded = false;
		result.hidden = true;
		receipt.textContent = '';
		outcomeMessage.textContent = '';
		root.querySelectorAll('[data-outcome]').forEach(button => { button.disabled = false; });
		setError('');
	}

	function renderSelected() {
		const codes = new Set(boxes.filter(box => box.checked).map(box => box.value));
		const oldValues = new Map(Array.from(amountList.querySelectorAll('input[data-code]')).map(input => [input.dataset.code, input.value]));
		amountList.replaceChildren();
		for (const box of boxes) {
			if (!codes.has(box.value)) continue;
			const label = document.createElement('label');
			label.className = 'mad-amount-row';
			const caption = document.createElement('span');
			caption.textContent = nameFor(box);
			const input = document.createElement('input');
			input.type = 'text';
			input.inputMode = 'numeric';
			input.autocomplete = 'off';
			input.placeholder = 'مبلغ به تومان';
			input.setAttribute('aria-label', 'مبلغ به تومان برای ' + nameFor(box));
			input.dataset.code = box.value;
			input.value = oldValues.get(box.value) || '';
			input.addEventListener('input', updateTotal);
			label.append(caption, input);
			amountList.append(label);
		}
		selected.hidden = codes.size === 0;
		continueButton.disabled = codes.size === 0;
		selectionCount.textContent = codes.size ? format(codes.size) + ' نیت انتخاب شده است.' : 'هنوز نیتی انتخاب نشده است.';
		submit.disabled = !MasjedDonation.mockEnabled || codes.size === 0;
		updateTotal();
	}

	function showStep(step, focus = true) {
		const showDetails = step === 'details';
		intentStep.hidden = showDetails;
		detailsStep.hidden = !showDetails;
		root.querySelectorAll('[data-step-indicator]').forEach(item => {
			if (item.dataset.stepIndicator === step) item.setAttribute('aria-current', 'step');
			else item.removeAttribute('aria-current');
		});
		if (!focus) return;
		if (showDetails) {
			stepTitle.focus();
			stepTitle.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' });
		} else {
			const firstSelected = boxes.find(box => box.checked);
			(firstSelected || continueButton).focus();
			intentStep.scrollIntoView({ behavior: 'auto', block: 'start' });
		}
	}

	function updateTotal() {
		const total = collectRows().reduce((sum, item) => sum + (Number.isSafeInteger(item.amount) ? item.amount : 0), 0);
		totalNode.textContent = total ? format(total) + ' تومان' : '—';
		stableFingerprint = '';
		stableKey = '';
		invalidateOrder();
	}

	async function idempotencyKey(rows) {
		const payloadFingerprint = JSON.stringify({ rows, province: provinceSelect.value, city: citySelect.value });
		let fingerprint;
		try {
			const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payloadFingerprint));
			fingerprint = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
		} catch (_) {
			fingerprint = 'volatile:' + payloadFingerprint;
		}
		if (fingerprint !== stableFingerprint) {
			stableFingerprint = fingerprint;
			if (fingerprint.startsWith('volatile:')) {
				stableKey = crypto.randomUUID();
				return stableKey;
			}
			let saved = null;
			try {
				saved = JSON.parse(sessionStorage.getItem(attemptStorageKey) || 'null');
			} catch (_) {
				saved = null;
			}
			if (saved?.fingerprint === fingerprint && saved.expires > Date.now() && /^[a-f0-9-]{36}$/i.test(saved.key || '')) {
				stableKey = saved.key;
			} else {
				stableKey = crypto.randomUUID();
			}
			try {
				sessionStorage.setItem(attemptStorageKey, JSON.stringify({ fingerprint, key: stableKey, expires: Date.now() + 86400000 }));
			} catch (_) {
				// The in-memory key still protects same-page duplicate submissions.
			}
		}
		return stableKey;
	}

	newAttemptButton.addEventListener('click', () => {
		try { sessionStorage.removeItem(attemptStorageKey); } catch (_) { /* Storage may be unavailable. */ }
		stableFingerprint = '';
		stableKey = '';
		order = null;
		boxes.forEach(box => { box.checked = false; });
		const defaultProvince = MasjedDonation.locationData?.provinces.find(item => String(item.id) === '106');
		const defaultCity = defaultProvince?.cities.find(item => String(item.id) === '1060003001272');
		if (defaultProvince && defaultCity) {
			provinceSelect.value = String(defaultProvince.id);
			citySelect.replaceChildren(new Option('انتخاب شهر', ''));
			for (const city of defaultProvince.cities) citySelect.add(new Option(city.name, String(city.id)));
			citySelect.disabled = false;
			citySelect.value = String(defaultCity.id);
		} else {
			provinceSelect.value = '';
			citySelect.replaceChildren(new Option('ابتدا استان را انتخاب کنید', ''));
			citySelect.disabled = true;
		}
		Object.values(donorFields).forEach(field => { field.value = ''; });
		renderSelected();
		invalidateOrder();
		showStep('intents');
	});

	async function post(action, values) {
		const body = new URLSearchParams({ action, nonce: MasjedDonation.nonce, ...values });
		const response = await fetch(MasjedDonation.ajaxUrl, { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8' }, body });
		const payload = await response.json();
		if (!response.ok || !payload.success) throw new Error(payload.data?.message || 'درخواست انجام نشد. پرداختی انجام نشده است.');
		return payload.data;
	}

	boxes.forEach(box => box.addEventListener('change', renderSelected));
	continueButton.addEventListener('click', () => {
		if (boxes.every(box => !box.checked)) return;
		showStep('details');
	});
	backButton.addEventListener('click', () => showStep('intents'));
	provinceSelect.addEventListener('change', () => {
		citySelect.replaceChildren(new Option(provinceSelect.value ? 'انتخاب شهر' : 'ابتدا استان را انتخاب کنید', ''));
		citySelect.disabled = !provinceSelect.value;
		if (provinceSelect.value && window.MasjedDonation.locationData) {
			const province = MasjedDonation.locationData.provinces.find(item => String(item.id) === provinceSelect.value);
			for (const city of province?.cities || []) citySelect.add(new Option(city.name, String(city.id)));
		}
		stableFingerprint = '';
		stableKey = '';
		invalidateOrder();
	});
	citySelect.addEventListener('change', () => { stableFingerprint = ''; stableKey = ''; invalidateOrder(); });
	Object.values(donorFields).forEach(field => field.addEventListener('input', () => {
		stableFingerprint = '';
		stableKey = '';
		try { sessionStorage.removeItem(attemptStorageKey); } catch (_) { /* Storage may be unavailable. */ }
		invalidateOrder();
	}));

	fetch(MasjedDonation.locationsUrl, { credentials: 'same-origin' }).then(response => {
		if (!response.ok) throw new Error('location_data_unavailable');
		return response.json();
	}).then(data => {
		if (!Array.isArray(data.provinces) || data.provinces.length !== 31) throw new Error('invalid_location_catalog');
		MasjedDonation.locationData = data;
		for (const province of data.provinces) provinceSelect.add(new Option(province.name, String(province.id)));
		const defaultProvince = data.provinces.find(item => String(item.id) === '106');
		const defaultCity = defaultProvince?.cities.find(item => String(item.id) === '1060003001272');
		if (!defaultProvince || !defaultCity) throw new Error('default_location_unavailable');
		provinceSelect.value = String(defaultProvince.id);
		citySelect.replaceChildren(new Option('انتخاب شهر', ''));
		for (const city of defaultProvince.cities) citySelect.add(new Option(city.name, String(city.id)));
		citySelect.disabled = false;
		citySelect.value = String(defaultCity.id);
		locationStatus.textContent = 'پیش‌فرض: خوزستان، اهواز. استان و شهر را در صورت نیاز تغییر دهید یا خالی بگذارید.';
	}).catch(() => {
		provinceSelect.value = '';
		citySelect.replaceChildren(new Option('ابتدا استان را انتخاب کنید', ''));
		citySelect.disabled = true;
		locationStatus.textContent = 'فهرست استان و شهر بارگذاری نشد؛ برای ادامه می‌توانید هر دو فیلد را خالی بگذارید.';
	});

	submit.addEventListener('click', async () => {
		if (!MasjedDonation.mockEnabled) return;
		setError('');
		const rows = collectRows();
		const total = rows.reduce((sum, item) => sum + item.amount, 0);
		if (!rows.length || rows.some(item => !Number.isSafeInteger(item.amount) || item.amount < MasjedDonation.minToman || item.amount > MasjedDonation.maxToman) || total > MasjedDonation.maxToman) {
			setError('برای هر نیت مبلغی بین ' + format(MasjedDonation.minToman) + ' تا ' + format(MasjedDonation.maxToman) + ' تومان وارد کنید.');
			return;
		}
		if (MasjedDonation.currencyCode !== 'IRT' && MasjedDonation.currencyCode !== 'IRR') {
			setError('واحد پول فروشگاه برای این فرم مناسب نیست؛ از مدیر پیش‌نمایش بخواهید واحد IRT یا IRR را تنظیم کند.');
			return;
		}
		submit.disabled = true;
		submit.textContent = 'در حال ثبت سفارش آزمایشی…';
		try {
			order = await post('masjed_alhadi_create_order', {
				items: JSON.stringify(rows),
				idempotency_key: await idempotencyKey(rows),
				province_id: provinceSelect.value,
				city_id: citySelect.value,
				donor_first_name: donorFields.firstName.value.trim(),
				donor_last_name: donorFields.lastName.value.trim(),
				donor_phone: normalize(donorFields.phone.value).trim(),
			});
			const receiptItems = Array.isArray(order.items) ? order.items.map(item => String(item.title) + ': ' + format(Number(item.amount_toman)) + ' تومان').join('؛ ') : '';
			receipt.textContent = 'کد پیگیری آزمایشی ' + String(order.order_number) + ' — ' + receiptItems + ' — جمع کل: ' + format(Number(order.total_toman)) + ' تومان — وضعیت WooCommerce: در انتظار پرداخت؛ هیچ درخواست بانکی ارسال نشده است.';
			if (order.mock_outcome) {
				outcomeRecorded = true;
				root.querySelectorAll('[data-outcome]').forEach(button => { button.disabled = true; });
				outcomeMessage.textContent = outcomeLabels[order.mock_outcome] || outcomeLabels.unknown;
			}
			result.hidden = false;
			result.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'center' });
		} catch (failure) {
			setError(failure.message || 'سفارش ثبت نشد.');
		} finally {
			submit.textContent = 'ثبت سفارش آزمایشی';
			submit.disabled = !MasjedDonation.mockEnabled || boxes.every(box => !box.checked);
		}
	});

	root.querySelectorAll('[data-outcome]').forEach(button => button.addEventListener('click', async () => {
		if (!order?.order_id || button.disabled || outcomeRecorded) return;
		root.querySelectorAll('[data-outcome]').forEach(item => { item.disabled = true; });
		outcomeMessage.textContent = 'در حال ثبت نتیجهٔ شبیه‌سازی…';
		try {
			const data = await post('masjed_alhadi_simulate_result', {
				order_id: String(order.order_id),
				order_key: order.order_key,
				outcome: button.dataset.outcome,
			});
			outcomeRecorded = true;
			const recordedOutcome = data.mock_outcome || button.dataset.outcome;
			outcomeMessage.textContent = outcomeLabels[recordedOutcome] || outcomeLabels.unknown;
			if (recordedOutcome !== button.dataset.outcome) outcomeMessage.textContent = 'نتیجهٔ قبلی این سفارش حفظ شد. ' + outcomeMessage.textContent;
			if (data.paid || data.order_status !== 'pending') outcomeMessage.textContent += ' وضعیت سفارش تغییر غیرمنتظره داشت؛ به مدیر محیط محلی اطلاع دهید.';
		} catch (failure) {
			outcomeMessage.textContent = failure.message || 'ثبت نتیجه انجام نشد؛ نتیجه را موفق فرض نکنید.';
		} finally {
			root.querySelectorAll('[data-outcome]').forEach(item => { item.disabled = outcomeRecorded; });
		}
	}));
})();
