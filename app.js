const intentMenu = [
  { code: 'mosque', name: 'کمک به مسجد', image: 'assets/cards/mosque.svg', children: [['mosque-current', 'هزینه های جاری مسجد'], ['mosque-ahlbayt', 'مراسمات اهل بیت']] },
  { code: 'religious', name: 'وجوهات شرعی', image: 'assets/cards/religious.webp', children: [['khums', 'خمس'], ['fitr', 'فطریه'], ['radmazalem', 'ردمظالم'], ['mod-rozeh', 'مد روزه']] },
  { code: 'aid', name: 'کمک به نیازمندان', image: 'assets/cards/aid.webp', children: [['sadaqa', 'صدقه'], ['food-package', 'بسته غذایی'], ['medical-aid', 'کمکهای درمانی'], ['education-aid', 'کمک هزینه تحصیلی'], ['orphans', 'کمک به ایتام'], ['marriage-aid', 'کمک هزینه ازدواج'], ['home-support', 'تأمین و تعمیر لوازم منزل'], ['employment', 'کمک به اشتغال']] },
  { code: 'monthly-sadaqa', name: 'صدقه اول ماه', image: 'assets/cards/monthly.svg' },
  { code: 'bread', name: 'نذر نان', image: 'assets/cards/bread.webp' },
  { code: 'sacrifice', name: 'قربانی', image: 'assets/cards/sacrifice.webp', children: [['sheep', 'ذبح گوسفند'], ['aqiqah', 'عقیقه']] },
  { code: 'general', name: 'نذرعام', image: 'assets/cards/general.svg' },
];

const approvalRequired = new Set(['khums', 'radmazalem', 'aqiqah']);
const leafItems = new Map(intentMenu.flatMap(item => item.children || [[item.code, item.name]]));
const grid = document.querySelector('#visual-card-grid');
const drawer = document.querySelector('#intent-drawer');
const selected = new Set(JSON.parse(sessionStorage.getItem('masjed-intents') || '[]').filter(code => leafItems.has(code) && !approvalRequired.has(code)));
let activeMenu = null;
let drawerReturnFocus = null;

function saveSelection() {
  sessionStorage.setItem('masjed-intents', JSON.stringify([...selected]));
  renderCards();
  if (drawer && !drawer.hidden && activeMenu) {
    drawerReturnFocus = grid?.querySelector(`.visual-card[data-code="${activeMenu.code}"]`) || drawerReturnFocus;
  }
  updateSelectionBar();
}

function updateSelectionBar() {
  const count = selected.size;
  const countNode = document.querySelector('#selected-count');
  const continueButton = document.querySelector('#continue-payment');
  if (countNode) countNode.textContent = `${new Intl.NumberFormat('fa-IR').format(count)} نیت انتخاب شده`;
  if (continueButton) continueButton.disabled = count === 0;
}

function renderCards() {
  if (!grid) return;
  grid.innerHTML = intentMenu.map(item => {
    const codes = item.children ? item.children.map(([code]) => code) : [item.code];
    const count = codes.filter(code => selected.has(code)).length;
    const isSelected = count > 0;
    const badge = count ? `<span class="card-selected-count">${new Intl.NumberFormat('fa-IR').format(count)} انتخاب</span>` : '';
    return `<article class="visual-card-wrap"><span class="card-flower flower-tl" aria-hidden="true"></span><span class="card-flower flower-br" aria-hidden="true"></span><button class="visual-card ${isSelected ? 'is-selected' : ''}" type="button" data-code="${item.code}" aria-pressed="${isSelected}"><span class="card-media" style="background-image:url('${item.image}')"></span><span class="card-shine" aria-hidden="true"></span><span class="card-overlay"><span class="card-title">${item.name}</span><span class="card-arrow" aria-hidden="true">${item.children ? '⌄' : '＋'}</span></span>${badge}</button></article>`;
  }).join('');
}

function openDrawer(item, trigger, focusCode = null) {
  activeMenu = item;
  drawerReturnFocus = trigger;
  document.querySelector('#drawer-title').textContent = item.name;
  const options = document.querySelector('#drawer-options');
  options.innerHTML = item.children.map(([code, name]) => {
    const disabled = approvalRequired.has(code);
    const checked = selected.has(code);
    return `<button class="drawer-option ${checked ? 'is-selected' : ''}" type="button" data-code="${code}" aria-pressed="${checked}" ${disabled ? 'disabled aria-describedby="approval-note"' : ''}><span class="drawer-check" aria-hidden="true">${checked ? '✓' : ''}</span><span class="drawer-option-copy"><b>${name}</b>${disabled ? '<small>دریافت آنلاین پس از تأیید مسجد فعال می‌شود</small>' : ''}</span><b class="drawer-arrow" aria-hidden="true">${checked ? '✓' : '＋'}</b></button>`;
  }).join('');
  drawer.hidden = false;
  drawer.classList.add('is-open');
  (focusCode ? drawer.querySelector(`.drawer-option[data-code="${focusCode}"]`) : drawer.querySelector('[data-drawer-close]'))?.focus();
}

function closeDrawer() {
  if (!drawer || drawer.hidden) return;
  const returnCode = activeMenu?.code;
  drawer.classList.remove('is-open');
  window.setTimeout(() => {
    drawer.hidden = true;
    const target = (returnCode && grid?.querySelector(`.visual-card[data-code="${returnCode}"]`))
      || (drawerReturnFocus?.isConnected ? drawerReturnFocus : null);
    target?.focus({ preventScroll: true });
  }, 180);
}

if (grid) {
  renderCards();
  grid.addEventListener('click', event => {
    const card = event.target.closest('.visual-card');
    if (!card) return;
    const item = intentMenu.find(entry => entry.code === card.dataset.code);
    if (item.children) return openDrawer(item, card);
    if (selected.has(item.code)) selected.delete(item.code); else selected.add(item.code);
    saveSelection();
  });
}

drawer?.addEventListener('click', event => {
  if (event.target === drawer || event.target.closest('[data-drawer-close]')) return closeDrawer();
  const option = event.target.closest('.drawer-option:not(:disabled)');
  if (!option) return;
  if (selected.has(option.dataset.code)) selected.delete(option.dataset.code); else selected.add(option.dataset.code);
  saveSelection();
  if (activeMenu) openDrawer(activeMenu, drawerReturnFocus, option.dataset.code);
});

document.querySelector('#continue-payment')?.addEventListener('click', () => {
  if (!selected.size) return;
  location.href = 'payment-form.html';
});

document.querySelectorAll('[data-size]').forEach(button => button.addEventListener('click', () => {
  grid?.classList.toggle('compact-grid', button.dataset.size === 'small');
  document.querySelectorAll('[data-size]').forEach(item => item.classList.toggle('active', item === button));
}));

const themeButton = document.querySelector('[data-theme-toggle]');
if (themeButton) {
  themeButton.addEventListener('click', () => {
    document.documentElement.classList.toggle('dark');
    themeButton.textContent = document.documentElement.classList.contains('dark') ? '☀' : '☾';
    localStorage.setItem('masjed-theme', document.documentElement.classList.contains('dark') ? 'dark' : 'light');
  });
  if (localStorage.getItem('masjed-theme') === 'dark') {
    document.documentElement.classList.add('dark');
    themeButton.textContent = '☀';
  }
}

document.addEventListener('keydown', event => {
  if (event.key === 'Escape') closeDrawer();
  if (event.key === 'Tab' && drawer && !drawer.hidden) {
    const focusable = [...drawer.querySelectorAll('button:not(:disabled)')];
    const first = focusable[0]; const last = focusable.at(-1);
    if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last.focus(); }
    else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first.focus(); }
  }
});

updateSelectionBar();
