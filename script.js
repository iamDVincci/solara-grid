const PHASES = [
  {
    time: '06:30',
    title: 'Dawn Harvest',
    solar: '3.4 kW',
    battery: '58%',
    home: '1.8 kW',
    nightOpacity: 0.14,
    glaze: 0.25,
    note: 'Morning irradiance begins charging the LFP vault while running baseline home circuits.'
  },
  {
    time: '13:00',
    title: 'Peak Solar',
    solar: '9.8 kW',
    battery: '100%',
    home: '4.6 kW',
    nightOpacity: 0.0,
    glaze: 0.0,
    note: 'Full rooftop array powers cooling, charges the EV wallbox, and keeps storage topped at 100%.'
  },
  {
    time: '18:45',
    title: 'Silent Switchover',
    solar: '1.1 kW',
    battery: '94%',
    home: '3.2 kW',
    nightOpacity: 0.62,
    glaze: 0.55,
    note: 'Grid drops out with 0ms islanding switchover. Zero generator noise, zero diesel consumed.'
  },
  {
    time: '23:30',
    title: 'Night Autonomy',
    solar: '0.0 kW',
    battery: '74%',
    home: '1.4 kW',
    nightOpacity: 1.0,
    glaze: 0.0,
    note: 'Overnight lighting, security, and bedroom cooling run silently with 14.8 kWh still in reserve.'
  }
];

const APPLIANCES = [
  { id: 'ac', name: 'Inverter AC (1.5 HP)', watts: 1200, hrs: 7 },
  { id: 'freezer', name: 'Deep Freezer', watts: 220, hrs: 12 },
  { id: 'pump', name: 'Borehole Pump', watts: 1100, hrs: 1.5 },
  { id: 'office', name: 'Home Office and Starlink', watts: 280, hrs: 9 },
  { id: 'fridge', name: 'Kitchen Refrigerator', watts: 350, hrs: 12 },
  { id: 'lights', name: 'LED Lighting Zone', watts: 140, hrs: 8 },
  { id: 'washer', name: 'Washing Machine', watts: 700, hrs: 1.2 },
  { id: 'ev', name: 'EV Wallbox Charger', watts: 7200, hrs: 1.8 },
  { id: 'cctv', name: 'Security and CCTV', watts: 90, hrs: 24 },
  { id: 'hob', name: 'Induction Hob', watts: 1800, hrs: 1.0 }
];

const PRESETS = {
  lagos3: { ac: 2, freezer: 1, pump: 1, office: 1, fridge: 1, lights: 2, washer: 1, ev: 0, cctv: 1, hob: 0 },
  lekkiEv: { ac: 4, freezer: 1, pump: 1, office: 2, fridge: 2, lights: 3, washer: 1, ev: 1, cctv: 2, hob: 1 },
  abujaStudio: { ac: 1, freezer: 0, pump: 0, office: 1, fridge: 1, lights: 1, washer: 0, ev: 0, cctv: 1, hob: 0 }
};

const HARDWARE = {
  panel: {
    title: 'Bifacial Roof Array',
    img: './assets/hw-panel.svg',
    alt: 'Matte black bifacial monocrystalline solar panel',
    copy: 'All-black monocrystalline N-type modules engineered to harvest reflected roof light and maintain peak output across high equatorial ambient temperatures.',
    specs: [
      ['Cell efficiency', '22.8% N-type TOPCon'],
      ['Unit output', '580W peak per panel'],
      ['Frame rating', 'IP68 anodized aluminum'],
      ['Warranty', '25-year performance guarantee']
    ]
  },
  battery: {
    title: 'LFP Battery Vault',
    img: './assets/hw-battery.svg',
    alt: 'Brushed aluminum and matte white wall-mounted LFP battery vault',
    copy: 'Zero-cobalt lithium iron phosphate cells sealed in a brushed architectural enclosure delivering 6,000+ silent deep cycles.',
    specs: [
      ['Module capacity', '10 kWh usable stackable'],
      ['Peak surge', '15 kW continuous islanded'],
      ['Cycle life', '6,000 cycles at 80% DoD'],
      ['Thermal noise', '0 dB passive cooling']
    ]
  },
  charger: {
    title: 'Bidirectional EV Charger',
    img: './assets/hw-charger.svg',
    alt: 'Matte graphite EV wall charger with neatly coiled cable',
    copy: 'Charges electric vehicles straight from excess midday solar and supports vehicle-to-home emergency reserve during extended outages.',
    specs: [
      ['Output power', '7.2 kW single / 11 kW three-phase'],
      ['Connector', 'Type 2 tethered 5m cable'],
      ['Protection', 'IP65 coastal weather sealed'],
      ['Control', 'Solar surplus auto-steering']
    ]
  },
  inverter: {
    title: 'Hybrid Smart Inverter',
    img: './assets/hw-inverter.svg',
    alt: 'Anodized aluminum hybrid smart solar inverter with machined cooling fins',
    copy: 'Instantaneous grid-to-battery switchover protects sensitive appliances, studio hardware, and home servers without rebooting.',
    specs: [
      ['Switchover', 'Under 10 ms automatic islanding'],
      ['MPPT trackers', '3 independent high-voltage inputs'],
      ['Peak efficiency', '97.8% conversion'],
      ['Warranty', '15-year hardware coverage']
    ]
  }
};

function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (_) {
    return fallback;
  }
}

function saveJSON(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch (_) {}
}

const state = {
  market: 'ng',
  preset: 'lagos3',
  counts: { ...PRESETS.lagos3 },
  reserveHours: 16,
  outageHours: 10,
  hwTab: 'panel',
  coastalAddon: false,
  kits: loadJSON('solara_kits_v1', []),
  recKit: { name: 'Solara Home 10kVA / 20kWh', priceLabel: '₦14,800,000' }
};

function notify(msg) {
  const el = document.getElementById('toast');
  el.textContent = msg;
  el.classList.add('is-on');
  clearTimeout(notify._t);
  notify._t = setTimeout(() => el.classList.remove('is-on'), 2400);
}

// Header & Mobile Drawer
const siteHeader = document.getElementById('site-header');
const syncHeader = () => siteHeader.classList.toggle('is-scrolled', window.scrollY > 52);
window.addEventListener('scroll', syncHeader, { passive: true });
syncHeader();

const mobileBtn = document.getElementById('mobile-menu-btn');
const mobileDrawer = document.getElementById('mobile-drawer');
mobileBtn.addEventListener('click', () => {
  const open = mobileDrawer.hidden;
  mobileDrawer.hidden = !open;
  mobileBtn.setAttribute('aria-expanded', String(open));
});
mobileDrawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => {
  mobileDrawer.hidden = true;
  mobileBtn.setAttribute('aria-expanded', 'false');
}));

// Day-to-Night Autonomy Scroll Scrub
const theater = document.getElementById('autonomy');
const plateDay = document.getElementById('plate-day');
const plateNight = document.getElementById('plate-night');
const twilightGlaze = document.getElementById('twilight-glaze');
const wipeLine = document.getElementById('wipe-line');
const phaseTime = document.getElementById('phase-time');
const phaseTitle = document.getElementById('phase-title');
const phaseNote = document.getElementById('phase-note');
const phaseFill = document.getElementById('phase-fill');
const svgSolar = document.getElementById('svg-solar-kw');
const svgBat = document.getElementById('svg-bat-pct');
const svgHome = document.getElementById('svg-home-kw');
const phaseRadios = Array.from(document.querySelectorAll('input[name="day-phase"]'));

function applyPhase(idx, pNorm = idx / 3) {
  const ph = PHASES[idx];
  phaseTime.textContent = ph.time;
  phaseTitle.textContent = ph.title;
  phaseNote.textContent = ph.note;
  svgSolar.textContent = ph.solar;
  svgBat.textContent = ph.battery;
  svgHome.textContent = ph.home;
  const wipePct = Math.round(ph.nightOpacity * 100);
  plateNight.style.clipPath = `inset(0 ${(100 - wipePct).toFixed(1)}% 0 0)`;
  wipeLine.style.left = `${wipePct}%`;
  wipeLine.style.opacity = wipePct > 1 && wipePct < 99 ? '0.9' : '0';
  twilightGlaze.style.opacity = String(ph.glaze);
  const scale = 1 + pNorm * 0.04;
  plateDay.style.transform = `scale(${scale.toFixed(3)})`;
  plateNight.style.transform = `scale(${scale.toFixed(3)})`;
  phaseFill.style.width = `${Math.round(((idx + 1) / PHASES.length) * 100)}%`;
  const r = phaseRadios.find((x) => Number(x.value) === idx);
  if (r && !r.checked) r.checked = true;
}

phaseRadios.forEach((radio) => {
  radio.addEventListener('change', (e) => {
    const idx = Number(e.target.value);
    applyPhase(idx);
    if (window.innerWidth > 900) {
      const travel = Math.max(1, theater.offsetHeight - window.innerHeight);
      window.scrollTo({ top: theater.offsetTop + (idx / 3) * travel, behavior: 'smooth' });
    }
  });
});

let rafPending = false;
function updateAutonomyScroll() {
  rafPending = false;
  if (window.innerWidth <= 900) return;
  const rect = theater.getBoundingClientRect();
  const travel = Math.max(1, theater.offsetHeight - window.innerHeight);
  const p = Math.max(0, Math.min(1, -rect.top / travel));

  // Crisp architectural twilight curtain wipe (zero double-exposure ghosting)
  const nightMix = Math.max(0, Math.min(1, (p - 0.14) / 0.72));
  const wipePct = nightMix * 100;
  const glazeMix = p > 0.2 && p < 0.72 ? Math.sin(((p - 0.2) / 0.52) * Math.PI) * 0.28 : 0;
  const scale = 1 + p * 0.04;

  plateNight.style.clipPath = `inset(0 ${(100 - wipePct).toFixed(2)}% 0 0)`;
  wipeLine.style.left = `${wipePct.toFixed(2)}%`;
  wipeLine.style.opacity = wipePct > 1 && wipePct < 99 ? '0.92' : '0';
  twilightGlaze.style.opacity = glazeMix.toFixed(3);
  plateDay.style.transform = `scale(${scale.toFixed(3)})`;
  plateNight.style.transform = `scale(${scale.toFixed(3)})`;

  const idx = p < 0.26 ? 0 : p < 0.56 ? 1 : p < 0.82 ? 2 : 3;
  const ph = PHASES[idx];
  phaseTime.textContent = ph.time;
  phaseTitle.textContent = ph.title;
  phaseNote.textContent = ph.note;
  svgSolar.textContent = ph.solar;
  svgBat.textContent = ph.battery;
  svgHome.textContent = ph.home;
  phaseFill.style.width = `${Math.round(Math.max(12, p * 100))}%`;
  const r = phaseRadios.find((x) => Number(x.value) === idx);
  if (r && !r.checked) r.checked = true;
}

window.addEventListener('scroll', () => {
  if (!rafPending) {
    rafPending = true;
    requestAnimationFrame(updateAutonomyScroll);
  }
}, { passive: true });
window.addEventListener('resize', updateAutonomyScroll, { passive: true });
updateAutonomyScroll();

// Appliance Load Calculator
const appListEl = document.getElementById('appliance-list');

function renderAppliances() {
  appListEl.innerHTML = APPLIANCES.map((a) => `
    <div class="appliance-row">
      <div class="app-info">
        <strong>${a.name}</strong>
        <span>${a.watts.toLocaleString('en-US')}W · ${a.hrs}h/day avg</span>
      </div>
      <div class="stepper">
        <button type="button" data-step="-1" data-app="${a.id}" aria-label="Decrease ${a.name}">-</button>
        <span data-qty="${a.id}">${state.counts[a.id] || 0}</span>
        <button type="button" data-step="1" data-app="${a.id}" aria-label="Increase ${a.name}">+</button>
      </div>
    </div>
  `).join('');

  appListEl.querySelectorAll('button[data-app]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.app;
      const delta = Number(btn.dataset.step);
      state.counts[id] = Math.max(0, Math.min(12, (state.counts[id] || 0) + delta));
      state.preset = 'custom';
      const customRadio = document.querySelector('input[name="preset"][value="custom"]');
      if (customRadio) customRadio.checked = true;
      renderAppliances();
      recalc();
    });
  });
}

function fmtMarketMoney(usd) {
  if (state.market === 'ng') {
    const ngn = Math.round((usd * 1580) / 50000) * 50000;
    return `₦${ngn.toLocaleString('en-US')}`;
  }
  return `$${Math.round(usd).toLocaleString('en-US')}`;
}

function renderLoadChart(dailyKwh, capKwh) {
  const solarPts = [];
  const socPts = [];
  let soc = 56;
  for (let h = 0; h <= 24; h += 2) {
    const sun = Math.max(0, Math.sin(((h - 6) / 12) * Math.PI));
    const gen = sun * (capKwh * 0.42);
    const load = (dailyKwh / 24) * 2;
    soc = Math.max(18, Math.min(100, soc + ((gen - load) / Math.max(10, capKwh)) * 100));
    const x = 32 + (h / 24) * 404;
    const sy = 152 - Math.min(120, gen * 8);
    const by = 152 - (soc / 100) * 120;
    solarPts.push(`${h === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${sy.toFixed(1)}`);
    socPts.push(`${h === 0 ? 'M' : 'L'} ${x.toFixed(1)} ${by.toFixed(1)}`);
  }

  document.getElementById('load-chart-svg').innerHTML = `
    <line x1="32" y1="152" x2="436" y2="152" stroke="rgba(16,23,21,0.16)" stroke-width="1"/>
    <line x1="32" y1="92" x2="436" y2="92" stroke="rgba(16,23,21,0.08)" stroke-width="1" stroke-dasharray="4 4"/>
    <line x1="32" y1="32" x2="436" y2="32" stroke="rgba(16,23,21,0.08)" stroke-width="1" stroke-dasharray="4 4"/>
    <path d="${solarPts.join(' ')}" fill="none" stroke="#D97706" stroke-width="2.5"/>
    <path d="${socPts.join(' ')}" fill="none" stroke="#0D9488" stroke-width="2.5"/>
    <text x="32" y="174" fill="#52605C" font-size="11">00:00</text>
    <text x="220" y="174" fill="#52605C" font-size="11" text-anchor="middle">12:00</text>
    <text x="436" y="174" fill="#52605C" font-size="11" text-anchor="end">24:00</text>
  `;
}

function recalc() {
  let peakW = 0;
  let dailyWh = 0;
  APPLIANCES.forEach((a) => {
    const qty = state.counts[a.id] || 0;
    peakW += qty * a.watts;
    dailyWh += qty * a.watts * a.hrs;
  });

  // Apply realistic diversity factor for simultaneous peak load
  const peakKw = (peakW * 0.68) / 1000;
  const dailyKwh = dailyWh / 1000;
  const neededKwh = dailyKwh * (state.reserveHours / 24);

  let kit;
  if (peakKw <= 4.2 && neededKwh <= 11) {
    kit = { name: 'Solara Core 5kVA / 10kWh', usd: 5900, cap: 10 };
  } else if (peakKw <= 8.5 && neededKwh <= 22) {
    kit = { name: 'Solara Home 10kVA / 20kWh', usd: 9350, cap: 20 };
  } else {
    kit = { name: 'Solara Estate 15kVA / 30kWh', usd: 14200, cap: 30 };
  }

  const addonUsd = state.coastalAddon ? 450 : 0;
  const totalUsd = kit.usd + addonUsd;

  const dieselLitersYear = Math.round(dailyKwh * 0.34 * state.outageHours * 18);
  const monthlySavingsUsd = state.market === 'ng'
    ? (dailyKwh * 30 * 0.14) + ((dieselLitersYear / 12) * 0.85)
    : dailyKwh * 30 * 0.28;
  const paybackMonths = monthlySavingsUsd > 0 ? Math.max(14, Math.round(totalUsd / monthlySavingsUsd)) : 0;

  const priceLabel = fmtMarketMoney(totalUsd);
  state.recKit = { name: kit.name, priceLabel };

  document.getElementById('rec-kit-name').textContent = kit.name;
  document.getElementById('rec-kit-price').textContent = priceLabel;
  document.getElementById('rec-peak').textContent = `${peakKw.toFixed(1)} kW`;
  document.getElementById('rec-daily').textContent = `${dailyKwh.toFixed(1)} kWh`;
  document.getElementById('rec-savings').textContent = fmtMarketMoney(monthlySavingsUsd);
  document.getElementById('rec-diesel').textContent = `${dieselLitersYear.toLocaleString('en-US')} L`;
  document.getElementById('rec-payback').textContent = paybackMonths ? `${paybackMonths} months` : 'N/A';

  document.getElementById('form-kit-summary').textContent = kit.name;
  document.getElementById('form-kit-price').textContent = priceLabel;
  renderLoadChart(dailyKwh, kit.cap);
}

document.querySelectorAll('input[name="market"]').forEach((r) => {
  r.addEventListener('change', (e) => { state.market = e.target.value; recalc(); });
});

document.querySelectorAll('input[name="preset"]').forEach((r) => {
  r.addEventListener('change', (e) => {
    const key = e.target.value;
    state.preset = key;
    if (PRESETS[key]) {
      state.counts = { ...PRESETS[key] };
      renderAppliances();
      recalc();
    }
  });
});

document.getElementById('reserve-range').addEventListener('input', (e) => {
  state.reserveHours = Number(e.target.value);
  document.getElementById('reserve-val').textContent = `${state.reserveHours} hours`;
  recalc();
});

document.getElementById('outage-range').addEventListener('input', (e) => {
  state.outageHours = Number(e.target.value);
  document.getElementById('outage-val').textContent = `${state.outageHours} hours`;
  recalc();
});

document.getElementById('reserve-kit-btn').addEventListener('click', () => {
  document.getElementById('reserve').scrollIntoView({ behavior: 'smooth' });
  notify(`${state.recKit.name} loaded into reservation form.`);
});

// Hardware Tabs
function renderHardware(key) {
  const hw = HARDWARE[key];
  document.getElementById('hw-img').src = hw.img;
  document.getElementById('hw-img').alt = hw.alt;
  document.getElementById('hw-title').textContent = hw.title;
  document.getElementById('hw-copy').textContent = hw.copy;
  document.getElementById('hw-specs').innerHTML = hw.specs.map((s) => `<div><dt>${s[0]}</dt><dd>${s[1]}</dd></div>`).join('');
}

document.querySelectorAll('input[name="hw-tab"]').forEach((r) => {
  r.addEventListener('change', (e) => {
    state.hwTab = e.target.value;
    renderHardware(state.hwTab);
  });
});

document.getElementById('hw-addon-check').addEventListener('change', (e) => {
  state.coastalAddon = e.target.checked;
  recalc();
  notify(state.coastalAddon ? 'Added coastal mounting and 25-year care.' : 'Removed coastal mounting add-on.');
});

// Saved Kits Drawer & Reservation Form
const scrim = document.getElementById('drawer-scrim');
const kitsDrawer = document.getElementById('kits-drawer');

function syncKits() {
  document.querySelectorAll('[data-kits-count]').forEach((el) => {
    el.textContent = String(state.kits.length);
  });
  const list = document.getElementById('kits-list');
  list.innerHTML = state.kits.length
    ? state.kits.map((k) => `
        <div class="saved-kit">
          <strong>${k.id} · ${k.kitName}</strong>
          <span class="tabular">${k.price} · ${k.city}</span>
          <span>${k.name} (${k.date})</span>
        </div>
      `).join('')
    : '<p class="hw-copy">No saved reservations yet. Reserve a recommended kit from the calculator to store it here.</p>';
}

function closeDrawer() {
  kitsDrawer.classList.remove('is-open');
  kitsDrawer.setAttribute('aria-hidden', 'true');
  scrim.hidden = true;
  document.body.style.overflow = '';
}

document.getElementById('open-kits').addEventListener('click', () => {
  syncKits();
  scrim.hidden = false;
  kitsDrawer.classList.add('is-open');
  kitsDrawer.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
});
document.getElementById('close-kits-drawer').addEventListener('click', closeDrawer);
scrim.addEventListener('click', closeDrawer);
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(); });

document.getElementById('clear-kits-btn').addEventListener('click', () => {
  state.kits = [];
  saveJSON('solara_kits_v1', state.kits);
  syncKits();
  notify('Cleared saved kits.');
});

document.getElementById('reserve-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const name = document.getElementById('res-name');
  const email = document.getElementById('res-email');
  const phone = document.getElementById('res-phone');
  const status = document.getElementById('res-status');
  if (!name.value.trim() || !email.value.trim() || !email.validity.valid || !phone.value.trim()) {
    status.textContent = 'Enter your name, valid email, and phone number.';
    return;
  }
  const id = `SLR-${Math.floor(1000 + Math.random() * 9000)}`;
  state.kits.unshift({
    id,
    kitName: state.recKit.name,
    price: state.recKit.priceLabel,
    name: name.value.trim(),
    city: document.getElementById('res-city').value,
    date: new Date().toISOString().slice(0, 10)
  });
  saveJSON('solara_kits_v1', state.kits);
  syncKits();
  e.target.reset();
  status.textContent = `Reservation logged under ${id}. Site survey scheduled.`;
  notify(`Saved reservation ${id}`);
});

// Newsletter
document.getElementById('newsletter-form').addEventListener('submit', (e) => {
  e.preventDefault();
  const email = document.getElementById('newsletter-email');
  const status = document.getElementById('newsletter-status');
  if (!email.value.trim() || !email.validity.valid) {
    status.textContent = 'Enter a valid email address.';
    return;
  }
  status.textContent = 'Subscribed to Solara Grid firmware and kit updates.';
  email.value = '';
});

// Giant Footer Wordmark
const wordmarkEl = document.getElementById('giant-wordmark');
function sizeWordmark() {
  if (!wordmarkEl || !wordmarkEl.parentElement) return;
  const probe = document.createElement('div');
  probe.style.cssText = 'position:absolute;visibility:hidden;white-space:nowrap;font:700 100px/0.88 "Outfit",sans-serif;letter-spacing:0.04em';
  probe.textContent = 'SOLARA GRID';
  document.body.append(probe);
  const ratio = probe.getBoundingClientRect().width / 100;
  probe.remove();
  const cs = getComputedStyle(wordmarkEl.parentElement);
  const avail = wordmarkEl.parentElement.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0');
  const fit = (Math.max(180, avail) * 0.96) / Math.max(1, ratio);
  wordmarkEl.style.fontSize = `${Math.max(30, Math.min(fit, 184))}px`;
}
sizeWordmark();
document.fonts.ready.then(sizeWordmark);
window.addEventListener('resize', sizeWordmark, { passive: true });

// Boot
renderAppliances();
recalc();
renderHardware('panel');
syncKits();
