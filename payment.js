const localHosts = new Set(['127.0.0.1', 'localhost']);
const localMockUrl = localHosts.has(location.hostname) ? 'http://127.0.0.1:8787' : '';
const API_BASE_URL = window.MASJED_API_BASE_URL !== undefined ? window.MASJED_API_BASE_URL : localMockUrl;
const MAX_TOTAL_TOMAN = 100_000_000;
const MIN_ITEM_TOMAN = 1_000;
const normalizeDigits = value => String(value || '').replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)).replace(/[٠-٩]/g, digit => '٠١٢٣٤٥٦٧٨٩'.indexOf(digit));
const money = value => new Intl.NumberFormat('fa-IR').format(value);
const intentNames = new Map([
  ['mosque-current', ['کمک به مسجد', 'هزینه های جاری مسجد']], ['mosque-ahlbayt', ['کمک به مسجد', 'مراسمات اهل بیت']],
  ['khums', ['وجوهات شرعی', 'خمس']], ['fitr', ['وجوهات شرعی', 'فطریه']], ['radmazalem', ['وجوهات شرعی', 'ردمظالم']], ['mod-rozeh', ['وجوهات شرعی', 'مد روزه']],
  ['sadaqa', ['کمک به نیازمندان', 'صدقه']], ['food-package', ['کمک به نیازمندان', 'بسته غذایی']], ['medical-aid', ['کمک به نیازمندان', 'کمکهای درمانی']], ['education-aid', ['کمک به نیازمندان', 'کمک هزینه تحصیلی']], ['orphans', ['کمک به نیازمندان', 'کمک به ایتام']], ['marriage-aid', ['کمک به نیازمندان', 'کمک هزینه ازدواج']], ['home-support', ['کمک به نیازمندان', 'تأمین و تعمیر لوازم منزل']], ['employment', ['کمک به نیازمندان', 'کمک به اشتغال']],
  ['monthly-sadaqa', ['صدقه اول ماه', '']], ['bread', ['نذر نان', '']], ['sheep', ['قربانی', 'ذبح گوسفند']], ['aqiqah', ['قربانی', 'عقیقه']], ['general', ['نذرعام', '']],
]);
const approvalRequired = new Set(['khums', 'radmazalem', 'aqiqah']);
const selected = [...new Set(JSON.parse(sessionStorage.getItem('masjed-intents') || '[]'))].filter(code => intentNames.has(code) && !approvalRequired.has(code));
const rowsHost = document.querySelector('#amount-rows');
const form = document.querySelector('#payment-form');
const totalNode = document.querySelector('#amount-summary');
const countNode = document.querySelector('#intent-count');
const amountError = document.querySelector('#amount-error');
const intentError = document.querySelector('#intent-error');
const provinceSelect = document.querySelector('#province');
const citySelect = document.querySelector('#city');
const dialog = document.querySelector('#status-dialog');
let activeTransaction = null;
let currentIdempotencyKey = null;

function itemLabel(code) { return intentNames.get(code).filter(Boolean).join(' / '); }

function amountInputs() { return [...document.querySelectorAll('.intent-amount')]; }

function updateTotal() {
  const total = amountInputs().reduce((sum, input) => sum + Number(normalizeDigits(input.value).replace(/\D/g, '') || 0), 0);
  totalNode.textContent = total ? `${money(total)} تومان` : '— تومان';
  countNode.textContent = new Intl.NumberFormat('fa-IR').format(amountInputs().length);
  return total;
}

function renderRows() {
  rowsHost.innerHTML = '';
  for (const code of selected) {
    const row = document.createElement('article');
    row.className = 'amount-row';
    row.dataset.code = code;
    const title = document.createElement('div');
    title.className = 'amount-row-title';
    const strong = document.createElement('strong');
    strong.textContent = itemLabel(code);
    const hint = document.createElement('small');
    hint.textContent = 'مبلغ این نیت جداگانه محاسبه می‌شود';
    title.append(strong, hint);
    const wrap = document.createElement('label');
    wrap.className = 'amount-input-wrap';
    wrap.setAttribute('for', `amount-${code}`);
    const input = document.createElement('input');
    input.id = `amount-${code}`;
    input.className = 'intent-amount';
    input.type = 'text';
    input.inputMode = 'numeric';
    input.autocomplete = 'off';
    input.placeholder = 'مثلاً ۵۰۰٬۰۰۰';
    input.setAttribute('aria-label', `مبلغ ${itemLabel(code)} به تومان`);
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^0-9۰-۹٠-٩]/g, '');
      currentIdempotencyKey = null;
      amountError.hidden = true;
      updateTotal();
    });
    input.addEventListener('blur', () => {
      const digits = normalizeDigits(input.value).replace(/\D/g, '');
      if (digits) input.value = new Intl.NumberFormat('fa-IR', { useGrouping: false }).format(Number(digits));
      updateTotal();
    });
    const toman = document.createElement('span'); toman.textContent = 'تومان';
    wrap.append(input, toman);
    const remove = document.createElement('button');
    remove.type = 'button'; remove.className = 'remove-intent'; remove.textContent = '×';
    remove.setAttribute('aria-label', `حذف نیت ${itemLabel(code)}`);
    remove.addEventListener('click', () => {
      const next = selected.filter(item => item !== code);
      sessionStorage.setItem('masjed-intents', JSON.stringify(next));
      location.reload();
    });
    row.append(title, wrap, remove);
    rowsHost.append(row);
  }
  if (!selected.length) {
    const note = document.createElement('p');
    note.className = 'empty-intents';
    note.innerHTML = 'هنوز نیتی انتخاب نشده است. <a href="cards-form.html">بازگشت به انتخاب نیت‌ها</a>';
    rowsHost.append(note);
  }
  updateTotal();
}

async function loadLocations() {
  try {
    const response = await fetch('assets/locations/iran-cities.json', { cache: 'force-cache' });
    if (!response.ok) throw new Error('location_data_unavailable');
    const data = await response.json();
    for (const province of data.provinces) {
      const option = document.createElement('option');
      option.value = String(province.id); option.textContent = province.name;
      provinceSelect.append(option);
    }
    document.querySelector('#location-status').textContent = `فهرست محلی شامل ${money(data.provinces.length)} استان و ${money(data.provinces.reduce((sum, item) => sum + item.cities.length, 0))} شهر است.`;
    provinceSelect.addEventListener('change', () => {
      citySelect.replaceChildren(new Option(provinceSelect.value ? 'انتخاب شهر' : 'ابتدا استان را انتخاب کنید', ''));
      citySelect.disabled = !provinceSelect.value;
      const province = data.provinces.find(item => String(item.id) === provinceSelect.value);
      for (const city of province?.cities || []) citySelect.add(new Option(city.name, String(city.id)));
      currentIdempotencyKey = null;
    });
    citySelect.addEventListener('change', () => { currentIdempotencyKey = null; });
  } catch {
    document.querySelector('#location-status').textContent = 'فهرست محلی استان و شهر بارگذاری نشد؛ برای ادامه می‌توانید این بخش اختیاری را خالی بگذارید.';
  }
}

function showDialog(message, allowOutcomes = false) {
  document.querySelector('#dialog-message').textContent = message;
  document.querySelector('#mock-outcomes').hidden = !allowOutcomes;
  dialog.hidden = false;
  dialog.querySelector('[data-close]')?.focus();
}

function renderReceipt(receipt) {
  const statusLabels = {
    created: 'ایجاد شده در محیط آزمایشی',
    pending: 'در انتظار نتیجهٔ آزمایشی',
    paid: 'موفق آزمایشی؛ تأیید بانکی نیست',
    failed: 'ناموفق آزمایشی',
    canceled: 'لغو شده در محیط آزمایشی',
    unknown: 'نامشخص؛ نیازمند بررسی',
  };
  document.querySelector('#receipt-status').textContent = statusLabels[receipt.status] || statusLabels.unknown;
  document.querySelector('#receipt-total').textContent = `${money(receipt.amount_toman)} تومان`;
  document.querySelector('#receipt-tracking').textContent = receipt.transaction_id || '—';
  const list = document.querySelector('#receipt-items');
  list.replaceChildren(...(receipt.items || []).map(item => {
    const row = document.createElement('li');
    row.textContent = `${itemLabel(item.code)} — ${money(item.toman)} تومان`;
    return row;
  }));
  document.querySelector('#receipt-details').hidden = false;
}

function idempotencyKey() {
  if (!currentIdempotencyKey) currentIdempotencyKey = crypto.randomUUID();
  return currentIdempotencyKey;
}

async function initiatePayment(payload) {
  if (!API_BASE_URL) return { transaction_id: `MOCK-${crypto.randomUUID()}`, status: 'pending', mock: true };
  const response = await fetch(`${API_BASE_URL}/api/payments/initiate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': idempotencyKey() },
    body: JSON.stringify(payload),
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'payment_initiation_failed');
  return result;
}

form?.addEventListener('submit', async event => {
  event.preventDefault();
  amountError.hidden = true; intentError.hidden = true;
  document.querySelector('#location-error').hidden = true;
  if (!selected.length) {
    intentError.textContent = 'ابتدا دست‌کم یک نیت مجاز انتخاب کنید.'; intentError.hidden = false; return;
  }
  if (provinceSelect.value && !citySelect.value) {
    const locationError = document.querySelector('#location-error');
    locationError.textContent = 'برای ثبت استان، شهر متناظر را هم انتخاب کنید یا هر دو فیلد را خالی بگذارید.';
    locationError.hidden = false;
    citySelect.focus();
    return;
  }
  const values = amountInputs().map(input => ({
    code: input.closest('.amount-row').dataset.code,
    toman: Number(normalizeDigits(input.value).replace(/\D/g, '') || 0),
  }));
  const totalToman = values.reduce((sum, item) => sum + item.toman, 0);
  if (values.some(item => !Number.isSafeInteger(item.toman) || item.toman < MIN_ITEM_TOMAN) || totalToman > MAX_TOTAL_TOMAN) {
    amountError.textContent = `برای هر نیت مبلغی دست‌کم ${money(MIN_ITEM_TOMAN)} تومان وارد کنید؛ جمع کل نباید از ${money(MAX_TOTAL_TOMAN)} تومان بیشتر شود.`;
    amountError.hidden = false; return;
  }
  const items = values.map(item => ({ code: item.code, amount: item.toman * 10 }));
  if (items.some(item => !Number.isSafeInteger(item.amount))) {
    amountError.textContent = 'مبلغ واردشده از محدودهٔ مجاز خارج است.'; amountError.hidden = false; return;
  }
  document.querySelector('#receipt-details').hidden = true;
  const payload = {
    currency: 'IRR',
    items,
    province_id: provinceSelect.value && citySelect.value ? Number(provinceSelect.value) : null,
    city_id: citySelect.value ? Number(citySelect.value) : null,
  };
  const submitButton = document.querySelector('#submit-payment');
  submitButton.disabled = true;
  submitButton.textContent = 'در حال آماده‌سازی…';
  try {
    const result = await initiatePayment(payload);
    activeTransaction = result;
    const receipt = { transaction_id: result.transaction_id, amount_toman: totalToman, items: values, status: result.status, mock: true };
    sessionStorage.setItem('masjed-last-payment', JSON.stringify(receipt));
    renderReceipt(receipt);
    if (result.payment_url && !result.mock) location.href = result.payment_url;
    else showDialog('این نمونه فقط وضعیت‌های آزمایشی را شبیه‌سازی می‌کند؛ پولی جابه‌جا نشده و درگاه بانکی واقعی متصل نیست.', true);
  } catch (error) {
    showDialog(error.message === 'idempotency_payload_conflict' ? 'این شناسهٔ پیگیری قبلاً برای اطلاعات دیگری استفاده شده است. صفحه را تازه‌سازی و دوباره تلاش کنید.' : 'سرویس آزمایشی پاسخ نداد. هیچ پرداختی انجام نشده است.');
  } finally {
    submitButton.disabled = false;
    submitButton.textContent = 'ادامه در محیط پرداخت آزمایشی';
  }
});

document.querySelectorAll('[data-outcome]').forEach(button => button.addEventListener('click', async () => {
  if (!activeTransaction) return;
  const outcome = button.dataset.outcome;
  const references = { paid: 'MOCK-PAID', failed: 'MOCK-FAILED', canceled: 'MOCK-CANCELED', unknown: 'MOCK-TIMEOUT' };
  button.disabled = true;
  let status = outcome;
  try {
    if (API_BASE_URL && !activeTransaction.transaction_id.startsWith('MOCK-')) {
      const response = await fetch(`${API_BASE_URL}/api/payments/verify`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ transaction_id: activeTransaction.transaction_id, provider_reference: references[outcome] }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error('verification_failed');
      status = result.status;
    }
    const labels = { paid: 'پرداخت آزمایشی موفق شد؛ این نتیجه بانکی نیست.', failed: 'پرداخت آزمایشی ناموفق بود.', canceled: 'پرداخت آزمایشی لغو شد.', unknown: 'وضعیت آزمایشی نامشخص است و به بررسی نیاز دارد.' };
    activeTransaction.status = status;
    const receipt = { ...JSON.parse(sessionStorage.getItem('masjed-last-payment') || '{}'), status };
    sessionStorage.setItem('masjed-last-payment', JSON.stringify(receipt));
    renderReceipt(receipt);
    document.querySelector('#dialog-message').textContent = labels[status] || labels.unknown;
    document.querySelector('#mock-outcomes').hidden = true;
    document.querySelector('.status-icon').textContent = status === 'paid' ? '✓' : status === 'unknown' ? '?' : '×';
  } catch {
    document.querySelector('#dialog-message').textContent = 'بررسی وضعیت آزمایشی انجام نشد. نتیجه را موفق فرض نکنید.';
  } finally { button.disabled = false; }
}));

document.querySelectorAll('[data-close]').forEach(button => button.addEventListener('click', () => { dialog.hidden = true; }));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && dialog && !dialog.hidden) dialog.hidden = true; });

renderRows();
loadLocations();
