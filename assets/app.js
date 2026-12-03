'use strict';
/* ============ Util ============ */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = (n) => 'Rp ' + Number(n).toLocaleString('id-ID');
const TZ = 'Asia/Jakarta';
const fmtDate = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric', timeZone: TZ });
const fmtShort = (d) => d.toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ });
const fmtTime = (d) => d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: TZ }).replace('.', ':');
const fmtDateTime = (iso) => { const d = new Date(iso); return fmtShort(d) + ' ' + fmtTime(d) + ' WIB'; };
const rand = (n) => Array.from(crypto.getRandomValues(new Uint8Array(n)), (b) => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[b % 32]).join('');
const store = {
  get(k, d) { try { const v = localStorage.getItem('hx_' + k); return v ? JSON.parse(v) : d; } catch { return d; } },
  set(k, v) { try { localStorage.setItem('hx_' + k, JSON.stringify(v)); } catch { /* penyimpanan penuh/diblokir */ } },
  del(k) { try { localStorage.removeItem('hx_' + k); } catch { /* abaikan */ } },
};
const maskNik = (n) => n.slice(0, 4) + '*'.repeat(10) + n.slice(-2);
const maskPhone = (p) => p.slice(0, 4) + '****' + p.slice(-3);
const ADMIN_FEE = 5000, MAX_TICKETS = 10, TERMS_VERSION = '1.0';

/* ============ Data (fiktif; ubah sesuka hati) ============ */
// Foto event: isi dengan path foto milik sendiri, contoh: 'jakarta-music-festival': 'assets/events/jmf.jpg'
const IMAGES = {};

const addDays = (n) => { const d = new Date(); d.setDate(d.getDate() + n); d.setHours(19, 0, 0, 0); return d; };
const slugify = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '');

const CATEGORIES = [
  ['pop', 'Pop', 'bi-music-note-beamed'], ['rock', 'Rock', 'bi-lightning-charge'], ['edm', 'EDM', 'bi-speaker'],
  ['jazz', 'Jazz', 'bi-music-note-list'], ['indie', 'Indie', 'bi-vinyl'], ['k-pop', 'K-Pop', 'bi-stars'],
  ['dangdut', 'Dangdut', 'bi-mic'], ['festival', 'Festival', 'bi-balloon-heart'], ['hip-hop', 'Hip Hop', 'bi-headphones'],
  ['classical', 'Classical', 'bi-music-note'],
].map(([slug, name, icon]) => ({ slug, name, icon }));
const catName = (slug) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;

// [judul, kategori, kota, venue, hari dari sekarang, populer, trending]
const RAW = [
  ['Jakarta Music Festival', 'festival', 'Jakarta', 'Istora Senayan', 20, 1, 1],
  ['Rock Nation Concert', 'rock', 'Jakarta', 'JIExpo Kemayoran', 28, 1, 1],
  ['EDM Universe Jakarta', 'edm', 'Jakarta', 'Gelora Bung Karno Arena', 35, 1, 1],
  ['Jazz Night Bandung', 'jazz', 'Bandung', 'Sasana Budaya Ganesha', 14, 0, 0],
  ['Indie Sunset Session', 'indie', 'Bandung', 'Sabuga ITB', 22, 0, 1],
  ['K-Pop Dream Stage', 'k-pop', 'Jakarta', 'Indonesia Arena', 45, 1, 0],
  ['Dangdut Meriah Nusantara', 'dangdut', 'Surabaya', 'Dyandra Convention Hall', 18, 0, 0],
  ['Pop Star Live Surabaya', 'pop', 'Surabaya', 'Grand City Convention', 30, 1, 0],
  ['Yogyakarta Jazz Garden', 'jazz', 'Yogyakarta', 'Stadion Mandala Krida', 40, 0, 1],
  ['Hip Hop Block Party', 'hip-hop', 'Yogyakarta', 'Lapangan Kenari', 25, 0, 0],
  ['Semarang Rock Fest', 'rock', 'Semarang', 'PRPP Semarang', 33, 0, 0],
  ['Pop Fiesta Semarang', 'pop', 'Semarang', 'Lapangan Simpang Lima', 50, 0, 0],
  ['Medan Rhythm Festival', 'festival', 'Medan', 'Lapangan Merdeka Medan', 38, 1, 0],
  ['Symphony in the Park', 'classical', 'Medan', 'Medan Convention Hall', 60, 0, 0],
  ['Makassar Beach EDM', 'edm', 'Makassar', 'Pantai Losari Arena', 27, 0, 1],
  ['Bali Sunset Festival', 'festival', 'Denpasar', 'Taman Budaya Bali', 55, 1, 1],
  ['Denpasar Acoustic Night', 'indie', 'Denpasar', 'Art Center Denpasar', 16, 0, 0],
  ['Orkestra Nusantara', 'classical', 'Jakarta', 'Teater Jakarta', 70, 0, 0],
];
const SETS = [
  [['Early Bird', 'Harga spesial terbatas', 1, 100], ['Regular', 'Akses area umum', 1.5, 400], ['VIP', 'Area depan + merchandise', 3, 120], ['VVIP', 'Meet & greet + area eksklusif', 5, 30]],
  [['Festival', 'Akses berdiri', 1, 500], ['Regular', 'Tribun umum', 1.4, 300], ['VIP', 'Tribun premium', 2.8, 80]],
  [['Regular', 'Akses area umum', 1, 350], ['VIP', 'Area prioritas', 2.2, 100], ['VVIP', 'Lounge eksklusif', 4, 25]],
];
const BASES = [150000, 175000, 200000, 250000, 125000, 300000];
const EVENTS = RAW.map(([title, cat, city, venue, days, popular, trending], i) => {
  const id = i + 1;
  const slug = slugify(title);
  const date = addDays(days);
  return {
    id, slug, title, cat, city, venue, date,
    end: new Date(date.getTime() + 5 * 3600e3),
    address: `${venue}, ${city}, Indonesia`,
    popular: !!popular, trending: !!trending, image: IMAGES[slug] || '',
    desc: `${title} adalah pertunjukan musik spesial di ${city}. Nikmati penampilan live, tata panggung megah, dan suasana tak terlupakan bersama ribuan penonton.\n\nPintu dibuka 2 jam sebelum acara. Tunjukkan e-ticket QR code Anda di pintu masuk.`,
    lineup: ['Headliner Fiktif', 'Guest Star A', 'Guest Star B', 'Opening Act'],
    tickets: SETS[i % 3].map(([name, desc, mult, quota], j) => {
      let sold = Math.floor(quota * [0.2, 0.45, 0.7, 0.1][(i + j) % 4]);
      if (i === 2 && j === 0) sold = quota;           // contoh tampilan "Habis"
      return { id: `${id}-${j}`, name, desc, price: Math.round((BASES[i % 6] * mult) / 1000) * 1000, quota, sold };
    }),
  };
});
const remaining = (t) => Math.max(0, t.quota - t.sold - (store.get('sold', {})[t.id] || 0));
const minPrice = (e) => Math.min(...e.tickets.map((t) => t.price));
const byDate = (a, b) => a.date - b.date;

/* ============ Komponen tampilan ============ */
const LOGO_DOTS = [[29, 22.5], [36, 22.5], [43, 22.5], [29, 29.5], [43, 29.5], [29, 36.5], [36, 36.5]];
const logo = (mode = 'dark', size = 28) => `<span class="hx-logo ${mode === 'dark' ? 'hx-logo--dark' : ''}">
  <svg class="hx-logo__mark" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="Hanatatix">
    <path class="body" d="M12 14H52a8 8 0 0 1 8 8V26a6 6 0 0 0 0 12V42a8 8 0 0 1-8 8H12a8 8 0 0 1-8-8V38a6 6 0 0 0 0-12V22a8 8 0 0 1 8-8Z"/>
    <line class="perf" x1="20" y1="20" x2="20" y2="44" stroke-width="2" stroke-linecap="round" stroke-dasharray="3 3.5"/>
    ${LOGO_DOTS.map(([x, y]) => `<rect class="detail" x="${x}" y="${y}" width="5" height="5" rx="1.2"/>`).join('')}
  </svg><span class="hx-logo__text">Hanata<span class="tix">tix</span></span></span>`;

const cover = (e) => e.image
  ? `<img class="w-100 h-100 object-fit-cover" src="${esc(e.image)}" alt="${esc(e.title)}" loading="lazy">`
  : `<div class="grad-${e.id % 4} d-flex align-items-center justify-content-center text-white fs-1"><i class="bi bi-ticket-perforated"></i></div>`;

const eventCard = (e) => `<a class="card event-card h-100 text-decoration-none" href="event.html?slug=${esc(e.slug)}">
  <div class="ratio ratio-16x9">${cover(e)}</div>
  <div class="card-body">
    <span class="badge text-bg-primary mb-2">${esc(catName(e.cat))}</span>
    <h6 class="fw-bold mb-1">${esc(e.title)}</h6>
    <div class="small text-secondary"><i class="bi bi-geo-alt"></i> ${esc(e.city)} · ${fmtShort(e.date)}</div>
    <div class="price mt-2">Mulai ${rp(minPrice(e))}</div>
  </div></a>`;
const grid = (list, cls = 'col-sm-6 col-lg-3') => list.length
  ? `<div class="row g-3">${list.map((e) => `<div class="${cls}">${eventCard(e)}</div>`).join('')}</div>`
  : '<p class="text-secondary">Belum ada event.</p>';
const notice = (type, msg) => `<div class="alert alert-${type}" role="alert">${msg}</div>`;
const notFound = () => `<div class="container py-5 text-center">${notice('warning', 'Halaman atau event tidak ditemukan.')}<a class="btn btn-primary" href="events.html">Lihat semua event</a></div>`;

// Pola mirip QR (hanya dekoratif, BUKAN QR yang bisa dipindai)
function qrSvg(seed, size = 112) {
  let h = 2166136261;
  for (const c of seed) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619) >>> 0; }
  const rnd = () => (h = (Math.imul(h, 1664525) + 1013904223) >>> 0) / 4294967296;
  const n = 21, m = size / n;
  const finder = (x, y) => [[0, 0], [n - 7, 0], [0, n - 7]].some(([ox, oy]) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7);
  const finderOn = (x, y) => { const [ox, oy] = [[0, 0], [n - 7, 0], [0, n - 7]].find(([a, b]) => x >= a && x < a + 7 && y >= b && y < b + 7); const a = x - ox, b = y - oy; return a === 0 || a === 6 || b === 0 || b === 6 || (a >= 2 && a <= 4 && b >= 2 && b <= 4); };
  let r = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const on = finder(x, y) ? finderOn(x, y) : rnd() > 0.52;
    if (on) r += `<rect x="${(x * m).toFixed(2)}" y="${(y * m).toFixed(2)}" width="${m.toFixed(2)}" height="${m.toFixed(2)}"/>`;
  }
  return `<svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" fill="#2B1B3D" role="img" aria-label="Pola QR contoh">${r}</svg>`;
}
const ticketCard = (o, tk) => {
  const p = o.passengers[tk.passenger]; const ev = EVENTS.find((e) => e.slug === o.eventSlug);
  return `<div class="ticket-card mb-3"><div class="ticket-card__main">
      <div class="small text-uppercase fw-bold text-secondary">E-Ticket · ${esc(tk.type)}</div>
      <div class="fs-5 fw-bold">${esc(o.eventTitle)}</div>
      <div class="small mt-1"><i class="bi bi-person"></i> ${esc(p.name)}</div>
      <div class="small"><i class="bi bi-geo-alt"></i> ${esc(ev?.venue ?? '')}, ${esc(ev?.city ?? '')}</div>
      <div class="small"><i class="bi bi-calendar-event"></i> ${ev ? fmtDate(ev.date) + ' · ' + fmtTime(ev.date) + ' WIB' : ''}</div>
    </div><div class="ticket-card__qr">${qrSvg(tk.code)}<div class="small fw-bold mt-1">${esc(tk.code)}</div></div></div>`;
};

/* ============ Autentikasi (DEMO: hanya di browser ini) ============ */
const auth = {
  user: () => store.get('session', null),
  async hash(pw, salt) {
    const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${salt}:${pw}`));
    return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
  },
  locked() { const f = store.get('fails', { n: 0, until: 0 }); return f.until > Date.now() ? Math.ceil((f.until - Date.now()) / 1000) : 0; },
  fail() { const f = store.get('fails', { n: 0, until: 0 }); f.n += 1; if (f.n >= 5) { f.until = Date.now() + 60000; f.n = 0; } store.set('fails', f); },
  async register(name, email, pw) {
    const users = store.get('users', []);
    if (users.some((u) => u.email === email)) return 'Email sudah terdaftar.';
    const salt = rand(16);
    users.push({ name, email, salt, hash: await this.hash(pw, salt) });
    store.set('users', users); store.set('session', { name, email });
    return null;
  },
  async login(email, pw) {
    const wait = this.locked(); if (wait) return `Terlalu banyak percobaan. Coba lagi dalam ${wait} detik.`;
    const u = store.get('users', []).find((x) => x.email === email);
    if (!u || (await this.hash(pw, u.salt)) !== u.hash) { this.fail(); return 'Email atau password salah.'; }
    store.del('fails'); store.set('session', { name: u.name, email: u.email });
    return null;
  },
  logout() { store.del('session'); location.href = 'index.html'; },
  require() {
    if (this.user()) return true;
    location.replace('login.html?next=' + encodeURIComponent(location.pathname.split('/').pop() + location.search));
    return false;
  },
};
const safeNext = (n) => (n && /^[a-z]+\.html(\?[A-Za-z0-9=&:,%._-]*)?$/i.test(n) ? n : 'index.html');

/* ============ Layout ============ */
function layout() {
  const page = document.body.dataset.page, u = auth.user();
  const link = (href, label, key) => `<li class="nav-item"><a class="nav-link ${page === key ? 'active' : ''}" href="${href}">${label}</a></li>`;
  $('#nav').innerHTML = `<div class="demo-bar text-center small py-1">Versi demo statis: login, checkout, dan pembayaran hanya simulasi dan tersimpan di browser ini.</div>
  <nav class="navbar navbar-expand-lg sticky-top"><div class="container">
    <a class="navbar-brand" href="index.html" aria-label="Hanatatix beranda">${logo('dark', 30)}</a>
    <button class="navbar-toggler border-0" type="button" data-bs-toggle="collapse" data-bs-target="#nv" aria-label="Menu"><span class="navbar-toggler-icon"></span></button>
    <div class="collapse navbar-collapse" id="nv">
      <ul class="navbar-nav me-auto">${link('index.html', 'Home', 'home')}${link('events.html', 'Event', 'events')}${link('orders.html', 'Pesanan Saya', 'orders')}</ul>
      <div class="d-flex align-items-center gap-2 py-2 py-lg-0">${u
        ? `<div class="dropdown"><button class="btn btn-outline-light btn-sm dropdown-toggle" data-bs-toggle="dropdown"><i class="bi bi-person-circle"></i> ${esc(u.name.slice(0, 18))}</button>
            <ul class="dropdown-menu dropdown-menu-end"><li><a class="dropdown-item" href="orders.html"><i class="bi bi-receipt"></i> Pesanan Saya</a></li>
            <li><hr class="dropdown-divider"></li><li><button class="dropdown-item text-danger" id="logoutBtn"><i class="bi bi-box-arrow-right"></i> Logout</button></li></ul></div>`
        : `<a href="login.html" class="btn btn-outline-light btn-sm">Login</a><a href="login.html?tab=register" class="btn btn-primary btn-sm">Register</a>`}</div>
    </div></div></nav>`;
  $('#footer').innerHTML = `<footer class="site-footer py-5 mt-4"><div class="container"><div class="row g-4">
    <div class="col-md-6">${logo('dark', 30)}<p class="small mt-2 mb-0 text-muted-hx">Platform penjualan tiket konser dengan e-ticket QR code. Situs ini adalah demo, semua event dan data bersifat fiktif.</p></div>
    <div class="col-6 col-md-3"><h6>Menu</h6><ul class="list-unstyled small"><li><a href="index.html">Home</a></li><li><a href="events.html">Event</a></li><li><a href="orders.html">Pesanan Saya</a></li></ul></div>
    <div class="col-6 col-md-3"><h6>Kontak</h6><ul class="list-unstyled small text-muted-hx"><li><i class="bi bi-envelope"></i> halo@hanatatix.test</li><li><i class="bi bi-geo-alt"></i> Jakarta, Indonesia</li></ul></div>
  </div><hr><p class="text-center small mb-0 text-muted-hx">© ${new Date().getFullYear()} Hanatatix. Seluruh hak cipta dilindungi.</p></div></footer>`;
  $('#logoutBtn')?.addEventListener('click', () => auth.logout());
}

/* ============ Halaman ============ */
const pages = {};

pages.home = () => {
  const list = EVENTS.slice().sort(byDate);
  const hero = list.find((e) => e.popular) || list[0];
  const tickets = hero.tickets.slice().sort((a, b) => a.price - b.price);
  const shown = tickets.slice(0, 3);
  const firstOpen = shown.find((t) => remaining(t) > 0);
  const dateText = `${fmtDate(hero.date)} · ${fmtTime(hero.date)} WIB`;
  $('#app').innerHTML = `
  <section class="hx-hero">
    <img class="hx-hero__bg" src="assets/hero/bg.jpg" alt="" id="heroBg">
    <div class="hx-hero__shade"></div>
    <div class="container position-relative"><div class="row g-4 align-items-center">
      <div class="col-lg-7">
        <div class="mb-3">${logo('dark', 28)}</div>
        <h1 class="hx-hero__title mb-3">Beli tiket konser favoritmu</h1>
        <p class="hx-hero__sub mb-4">Pesan cepat tanpa antre, e-ticket QR code langsung ada di akunmu.</p>
        <div class="glass hx-info mb-3">
          <div class="hx-info__label">Event pilihan</div>
          <div class="hx-info__event">${esc(hero.title)}</div>
          <div class="hx-info__city">${esc(hero.city)}</div>
          <div class="hx-info__venue">${esc(hero.venue)}</div>
          <div class="hx-info__meta"><i class="bi bi-calendar-event"></i> ${dateText}</div>
        </div>
        <div class="glass hx-note d-flex flex-wrap align-items-center gap-3">
          <p class="mb-0 small flex-grow-1">${esc(hero.desc.split('\n')[0].slice(0, 140))}</p>
          <a href="event.html?slug=${esc(hero.slug)}" class="btn btn-outline-light btn-sm">Lihat detail</a>
        </div>
      </div>
      <div class="col-lg-5"><form class="glass hx-buy" id="quickBuy">
        <div class="hx-buy__poster ratio ratio-16x9">${cover(hero)}</div>
        <div class="hx-buy__label">Pilih tiket</div>
        <div class="row row-cols-3 g-2">${shown.map((t) => `<div class="col"><label class="hx-tile">
          <input type="radio" name="pick" value="${t.id}" ${firstOpen && firstOpen.id === t.id ? 'checked' : ''} ${remaining(t) ? '' : 'disabled'}>
          <span class="box"><span class="name">${esc(t.name.slice(0, 16))}</span><span class="cost">${rp(t.price)}</span><span class="left">${remaining(t) ? 'Sisa ' + remaining(t) : 'Habis'}</span></span></label></div>`).join('')}</div>
        ${tickets.length > 3 ? `<div class="small mt-2 text-secondary">+${tickets.length - 3} tipe tiket lain di halaman detail.</div>` : ''}
        <button class="btn btn-primary btn-lg w-100 mt-3 hx-cta" ${firstOpen ? '' : 'disabled'}>Beli Tiket</button>
        <div class="small text-center mt-2 text-secondary">Biaya admin ${rp(ADMIN_FEE)} per pesanan · Maks. ${MAX_TICKETS} tiket</div>
      </form></div>
    </div></div>
  </section>
  <div class="container pb-4">
    <section class="my-5"><h4 class="fw-bold mb-3">Event Populer Lainnya</h4>${grid(list.filter((e) => e.popular && e !== hero).slice(0, 4))}</section>
    <section class="my-5"><h4 class="fw-bold mb-3">Kategori Event</h4><div class="d-flex flex-wrap gap-2">${CATEGORIES.map((c) => `<a class="cat-pill" href="events.html?cat=${c.slug}"><i class="bi ${c.icon}"></i> ${c.name}</a>`).join('')}</div></section>
    <section class="my-5"><div class="d-flex justify-content-between align-items-center mb-3"><h4 class="fw-bold mb-0">Event Trending</h4><a href="events.html" class="small">Lihat semua</a></div>${grid(list.filter((e) => e.trending).slice(0, 4))}</section>
    <section class="my-5"><h4 class="fw-bold mb-3">Event Terbaru</h4>${grid(EVENTS.slice().sort((a, b) => b.id - a.id).slice(0, 4))}</section>
  </div>`;
  $('#heroBg').addEventListener('error', (e) => e.target.remove());
  $('#quickBuy').addEventListener('submit', (ev) => {
    ev.preventDefault();
    const pick = $('input[name=pick]:checked'); if (!pick) return;
    location.href = `checkout.html?event=${hero.slug}&q=${pick.value}:1`;
  });
};

pages.events = () => {
  const p = new URLSearchParams(location.search);
  const q = (p.get('q') || '').trim().toLowerCase().slice(0, 60), cat = p.get('cat') || '', city = p.get('city') || '';
  const cities = [...new Set(EVENTS.map((e) => e.city))].sort();
  const res = EVENTS.filter((e) => (!q || e.title.toLowerCase().includes(q)) && (!cat || e.cat === cat) && (!city || e.city === city)).sort(byDate);
  $('#app').innerHTML = `<div class="container py-4">
    <h3 class="fw-bold mb-3">Semua Event</h3>
    <form class="card card-body mb-4" method="get"><div class="row g-2 align-items-end">
      <div class="col-md-5"><label class="form-label small" for="q">Cari event</label><input id="q" name="q" class="form-control" maxlength="60" value="${esc(q)}" placeholder="Nama event"></div>
      <div class="col-6 col-md-3"><label class="form-label small" for="cat">Kategori</label><select id="cat" name="cat" class="form-select"><option value="">Semua</option>${CATEGORIES.map((c) => `<option value="${c.slug}" ${c.slug === cat ? 'selected' : ''}>${c.name}</option>`).join('')}</select></div>
      <div class="col-6 col-md-2"><label class="form-label small" for="city">Kota</label><select id="city" name="city" class="form-select"><option value="">Semua</option>${cities.map((c) => `<option ${c === city ? 'selected' : ''}>${esc(c)}</option>`).join('')}</select></div>
      <div class="col-md-2 d-grid"><button class="btn btn-primary">Cari</button></div></div></form>
    <div class="small text-secondary mb-3">${res.length} event ditemukan</div>${grid(res)}</div>`;
};

pages.event = () => {
  const e = EVENTS.find((x) => x.slug === new URLSearchParams(location.search).get('slug'));
  if (!e) { $('#app').innerHTML = notFound(); return; }
  document.title = `${e.title} | Hanatatix`;
  const qty = {};
  $('#app').innerHTML = `<div class="container py-4"><div class="row g-4">
    <div class="col-lg-7">
      <div class="card overflow-hidden mb-3"><div class="ratio ratio-16x9">${cover(e)}</div></div>
      <span class="badge text-bg-primary mb-2">${esc(catName(e.cat))}</span>
      <h2 class="fw-bold">${esc(e.title)}</h2>
      <div class="mb-3"><div><i class="bi bi-calendar-event"></i> ${fmtDate(e.date)} · ${fmtTime(e.date)}–${fmtTime(e.end)} WIB</div><div><i class="bi bi-geo-alt"></i> ${esc(e.venue)}, ${esc(e.city)}</div></div>
      <div class="card card-body mb-3"><h6 class="fw-bold">Deskripsi</h6><p class="mb-0" style="white-space:pre-line">${esc(e.desc)}</p></div>
      <div class="card card-body"><h6 class="fw-bold">Lineup</h6><ul class="mb-0">${e.lineup.map((l) => `<li>${esc(l)}</li>`).join('')}</ul></div>
    </div>
    <div class="col-lg-5"><div class="card card-body sticky-lg-top" style="top:5rem"><h5 class="fw-bold">Pilih Tiket</h5>
      ${e.tickets.map((t) => `<div class="d-flex justify-content-between align-items-center border-bottom py-3 gap-2">
        <div><div class="fw-semibold">${esc(t.name)}</div><div class="small text-secondary">${esc(t.desc)}</div><div class="price">${rp(t.price)}</div><div class="small text-secondary">${remaining(t) ? 'Sisa ' + remaining(t) : '<span class="text-danger">Habis</span>'}</div></div>
        <div class="input-group input-group-sm stepper" data-id="${t.id}"><button type="button" class="btn btn-outline-light" data-d="-1" aria-label="Kurangi" ${remaining(t) ? '' : 'disabled'}>−</button><span class="form-control text-center" data-qty>0</span><button type="button" class="btn btn-outline-light" data-d="1" aria-label="Tambah" ${remaining(t) ? '' : 'disabled'}>+</button></div></div>`).join('')}
      <div class="d-flex justify-content-between mt-3"><span>Subtotal</span><strong id="sub">Rp 0</strong></div>
      <div class="small text-secondary">Biaya admin ${rp(ADMIN_FEE)} per pesanan · Maks. ${MAX_TICKETS} tiket</div>
      <div id="msg" class="small text-danger mt-2" role="alert"></div>
      <button class="btn btn-primary btn-lg w-100 mt-2" id="go">Lanjut ke Syarat &amp; Ketentuan</button></div></div>
  </div></div>`;
  const refresh = () => {
    $$('.stepper').forEach((s) => { $('[data-qty]', s).textContent = qty[s.dataset.id] || 0; });
    $('#sub').textContent = rp(e.tickets.reduce((a, t) => a + t.price * (qty[t.id] || 0), 0));
  };
  $$('.stepper button').forEach((b) => b.addEventListener('click', () => {
    const id = b.closest('.stepper').dataset.id, t = e.tickets.find((x) => x.id === id);
    const total = Object.values(qty).reduce((a, n) => a + n, 0), next = (qty[id] || 0) + Number(b.dataset.d);
    $('#msg').textContent = '';
    if (next < 0) return;
    if (next > remaining(t)) { $('#msg').textContent = 'Stok tiket tidak cukup.'; return; }
    if (Number(b.dataset.d) > 0 && total >= MAX_TICKETS) { $('#msg').textContent = `Maksimal ${MAX_TICKETS} tiket per pesanan.`; return; }
    qty[id] = next; refresh();
  }));
  $('#go').addEventListener('click', () => {
    const q = Object.entries(qty).filter(([, n]) => n > 0).map(([id, n]) => `${id}:${n}`).join(',');
    if (!q) { $('#msg').textContent = 'Pilih minimal 1 tiket.'; return; }
    location.href = `checkout.html?event=${e.slug}&q=${q}`;
  });
};

/* ---- Checkout ---- */
const TERMS = {
  summary: [
    'Tiket yang sudah dibeli tidak dapat ditukar atau diuangkan kembali, kecuali event dibatalkan penyelenggara.',
    'Data penumpang harus benar dan sesuai identitas. Tiket diterbitkan atas nama penumpang.',
    'Jika membeli untuk orang lain, Anda bertanggung jawab atas kebenaran data dan telah memperoleh izin dari pemilik data.',
    'Setiap tiket hanya berlaku satu kali masuk dan bersifat pribadi. Jangan membagikan kode tiket.',
  ],
  full: [
    ['1. Pembelian tiket', 'Pemesanan dianggap sah setelah pembayaran berhasil. Harga yang berlaku adalah harga saat pemesanan dibuat, ditambah biaya admin per pesanan.'],
    ['2. Data penumpang', 'Pemesan wajib mengisi data penumpang dengan benar (nama, NIK, nomor telepon, alamat, tanggal lahir, jenis kelamin). Data yang tidak benar dapat menyebabkan tiket ditolak di pintu masuk tanpa pengembalian dana.'],
    ['3. Membeli untuk orang lain', 'Pemesan yang mengisi data orang lain menyatakan telah mendapat izin dari pemilik data dan bertanggung jawab penuh atas kebenarannya.'],
    ['4. Pembayaran', 'Pesanan harus dibayar dalam 60 menit. Pesanan yang tidak dibayar akan dibatalkan otomatis dan stok dikembalikan.'],
    ['5. Pembatalan dan pengembalian dana', 'Tiket tidak dapat dibatalkan atau ditukar setelah pembayaran, kecuali event dibatalkan oleh penyelenggara.'],
    ['6. Penggunaan e-ticket', 'E-ticket berlaku untuk satu kali masuk atas nama penumpang. Kode yang digandakan atau disalahgunakan dapat dinonaktifkan.'],
    ['7. Data pribadi', 'Data pribadi digunakan hanya untuk penerbitan tiket dan verifikasi di pintu masuk. NIK dan nomor telepon ditampilkan sebagian (disamarkan).'],
    ['8. Perubahan syarat', `Syarat dapat diperbarui. Versi yang Anda setujui dicatat bersama waktu persetujuan. Versi saat ini: ${TERMS_VERSION}.`],
  ],
};
const STEPS = ['Pilih Tiket', 'Syarat & Ketentuan', 'Data Penumpang', 'Review', 'Pembayaran', 'Tiket Terbit'];
const stepper = (cur) => `<ol class="list-unstyled d-flex flex-wrap gap-2 mb-4" aria-label="Langkah pemesanan">${STEPS.map((l, i) => {
  const n = i + 1, st = n < cur ? 'done' : n === cur ? 'active' : 'todo';
  return `<li class="cstep ${st}" ${st === 'active' ? 'aria-current="step"' : ''}><span class="num">${st === 'done' ? '✓' : n}</span><span class="lbl">${l}</span></li>`;
}).join('')}</ol>`;

const V = {
  name: (v) => /^[\p{L}][\p{L}\s.'’-]{1,99}$/u.test(v.trim()) || 'Nama hanya boleh huruf, spasi, titik, apostrof, atau tanda hubung (2–100 karakter).',
  nik: (v) => /^\d{16}$/.test(v) || 'NIK harus 16 digit angka, tanpa huruf atau simbol.',
  phone: (v) => /^(?:\+62|62|0)8\d{8,11}$/.test(v.replace(/[\s-]/g, '')) || 'Nomor tidak valid. Contoh: 08123456789 atau +628123456789.',
  email: (v) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Format email tidak valid.',
  address: (v) => (v.trim().length >= 10 && v.trim().length <= 255) || 'Alamat wajib diisi (10–255 karakter).',
  dob: (v) => { const d = new Date(v); if (!v || isNaN(d)) return 'Tanggal lahir wajib diisi.'; if (d > new Date()) return 'Tanggal lahir tidak boleh di masa depan.'; const age = (Date.now() - d) / 31557600000; return age <= 120 || 'Tanggal lahir tidak wajar.'; },
  gender: (v) => ['L', 'P'].includes(v) || 'Pilih jenis kelamin.',
};
const ageOf = (iso) => Math.floor((Date.now() - new Date(iso)) / 31557600000);

pages.checkout = () => {
  if (!auth.require()) return;
  const p = new URLSearchParams(location.search), root = $('#app');
  const ev = EVENTS.find((e) => e.slug === p.get('event'));
  if (!ev) { root.innerHTML = notFound(); return; }
  const qty = {};
  (p.get('q') || '').split(',').forEach((x) => { const [id, n] = x.split(':'); const t = ev.tickets.find((y) => y.id === id); const k = parseInt(n, 10); if (t && k > 0) qty[id] = Math.min(k, remaining(t)); });
  const lines = ev.tickets.filter((t) => qty[t.id] > 0).map((t) => ({ t, n: qty[t.id] }));
  const count = lines.reduce((a, l) => a + l.n, 0);
  if (!count || count > MAX_TICKETS) { root.innerHTML = `<div class="container py-5 text-center">${notice('warning', 'Pilih tiket terlebih dahulu.')}<a class="btn btn-primary" href="event.html?slug=${esc(ev.slug)}">Pilih tiket</a></div>`; return; }
  const slots = lines.flatMap((l) => Array(l.n).fill(l.t));
  const subtotal = lines.reduce((a, l) => a + l.t.price * l.n, 0), total = subtotal + ADMIN_FEE;
  const user = auth.user();
  const S = { terms: null, ticketFor: 'self', booker: { name: user.name, email: user.email, phone: '' }, passengers: [], method: 'qris' };
  const wrap = (cur, html) => { root.innerHTML = `<div class="container py-4" style="max-width:900px">${stepper(cur)}${html}</div>${termsModal()}`; window.scrollTo(0, 0); };
  const summaryCard = () => `<div class="card card-body mb-3"><div class="fw-bold">${esc(ev.title)}</div>
    <div class="small text-secondary">${fmtDate(ev.date)} · ${esc(ev.venue)}, ${esc(ev.city)}</div>
    <table class="table table-sm mt-2 mb-0"><tbody>${lines.map((l) => `<tr><td>${esc(l.t.name)} × ${l.n}</td><td class="text-end">${rp(l.t.price * l.n)}</td></tr>`).join('')}
    <tr><td>Biaya admin</td><td class="text-end">${rp(ADMIN_FEE)}</td></tr><tr class="fw-bold"><td>Total</td><td class="text-end">${rp(total)}</td></tr></tbody></table></div>`;
  const termsModal = () => `<div class="modal fade" id="termsModal" tabindex="-1" aria-labelledby="tmT" aria-hidden="true"><div class="modal-dialog modal-dialog-scrollable modal-lg"><div class="modal-content">
    <div class="modal-header"><h5 class="modal-title" id="tmT">Syarat &amp; Ketentuan Hanatatix (v${TERMS_VERSION})</h5><button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Tutup"></button></div>
    <div class="modal-body">${TERMS.full.map(([h, t]) => `<h6 class="fw-bold">${h}</h6><p>${t}</p>`).join('')}</div></div></div></div>`;
  const termsList = () => `<ul class="small mb-2">${TERMS.summary.map((s) => `<li>${s}</li>`).join('')}</ul><a href="#" data-bs-toggle="modal" data-bs-target="#termsModal">Baca selengkapnya</a>`;

  // Langkah 2: Syarat & Ketentuan
  const stepTerms = () => {
    wrap(2, `${summaryCard()}<div class="card card-body"><h5 class="fw-bold">Syarat &amp; Ketentuan</h5>${termsList()}
      <div class="form-check mt-3"><input class="form-check-input" type="checkbox" id="tc"><label class="form-check-label" for="tc">Saya telah membaca dan menyetujui Syarat &amp; Ketentuan</label></div>
      <div class="d-flex gap-2 mt-3 flex-wrap"><a class="btn btn-outline-light" href="event.html?slug=${esc(ev.slug)}">Kembali</a><button class="btn btn-primary" id="next" disabled>Lanjut ke Pengisian Data</button></div></div>`);
    $('#tc').addEventListener('change', (e) => { $('#next').disabled = !e.target.checked; });
    $('#next').addEventListener('click', () => {
      if (!$('#tc').checked) return;
      S.terms = { version: TERMS_VERSION, acceptedAt: new Date().toISOString(), scope: 'pre_checkout' };
      const log = store.get('terms_acceptances', []); log.unshift({ email: user.email, event: ev.slug, ...S.terms, userAgent: navigator.userAgent.slice(0, 200) });
      store.set('terms_acceptances', log.slice(0, 200));
      stepData();
    });
  };

  // Langkah 3: Data pemesan & penumpang
  const pForm = (i) => { const d = S.passengers[i] || {}; const id = (k) => `p${i}_${k}`; const f = (k, label, input) => `<div class="col-md-6"><label class="form-label" for="${id(k)}">${label} <span class="text-danger">*</span></label>${input}<div class="invalid-feedback" id="${id(k)}-err"></div></div>`;
    return `<div class="card card-body mb-3"><h6 class="fw-bold">Penumpang ${i + 1} <span class="badge text-bg-primary">${esc(slots[i].name)}</span></h6><div class="row g-3">
      ${f('name', 'Nama lengkap', `<input id="${id('name')}" class="form-control" maxlength="100" autocomplete="off" value="${esc(d.name || '')}">`)}
      ${f('nik', 'NIK (16 digit)', `<input id="${id('nik')}" class="form-control" inputmode="numeric" maxlength="16" autocomplete="off" value="${esc(d.nik || '')}">`)}
      ${f('phone', 'Nomor telepon', `<input id="${id('phone')}" class="form-control" inputmode="tel" maxlength="16" placeholder="08xxxxxxxxxx" value="${esc(d.phone || '')}">`)}
      ${f('dob', 'Tanggal lahir', `<input id="${id('dob')}" type="date" class="form-control" max="${new Date().toISOString().slice(0, 10)}" value="${esc(d.dob || '')}">`)}
      ${f('gender', 'Jenis kelamin', `<select id="${id('gender')}" class="form-select"><option value="">Pilih…</option><option value="L" ${d.gender === 'L' ? 'selected' : ''}>Laki-laki</option><option value="P" ${d.gender === 'P' ? 'selected' : ''}>Perempuan</option></select>`)}
      ${f('address', 'Alamat', `<textarea id="${id('address')}" class="form-control" rows="2" maxlength="255">${esc(d.address || '')}</textarea>`)}
    </div></div>`; };
  const stepData = () => {
    wrap(3, `${summaryCard()}<form id="dataForm" novalidate>
      <div class="card card-body mb-3"><h5 class="fw-bold">Data Pemesan dan Penumpang</h5>
        <div class="btn-group mb-2" role="group" aria-label="Tiket untuk">
          <input type="radio" class="btn-check" name="for" id="forSelf" value="self" ${S.ticketFor === 'self' ? 'checked' : ''}><label class="btn btn-outline-light" for="forSelf">Tiket untuk saya sendiri</label>
          <input type="radio" class="btn-check" name="for" id="forOther" value="other" ${S.ticketFor === 'other' ? 'checked' : ''}><label class="btn btn-outline-light" for="forOther">Tiket untuk orang lain</label></div>
        <div class="alert alert-warning small ${S.ticketFor === 'other' ? '' : 'd-none'}" id="otherNote">Anda membayar pesanan ini, tetapi tiket diterbitkan atas nama penumpang. Anda bertanggung jawab atas kebenaran data penumpang dan telah mendapat izin dari pemilik data.</div>
        <h6 class="fw-bold mt-2">Data pemesan (yang membayar)</h6><div class="row g-3">
          <div class="col-md-4"><label class="form-label" for="b_name">Nama</label><input id="b_name" class="form-control" maxlength="100" value="${esc(S.booker.name)}"><div class="invalid-feedback" id="b_name-err"></div></div>
          <div class="col-md-4"><label class="form-label" for="b_email">Email</label><input id="b_email" type="email" class="form-control" maxlength="120" value="${esc(S.booker.email)}"><div class="invalid-feedback" id="b_email-err"></div></div>
          <div class="col-md-4"><label class="form-label" for="b_phone">Nomor telepon</label><input id="b_phone" class="form-control" inputmode="tel" maxlength="16" placeholder="08xxxxxxxxxx" value="${esc(S.booker.phone)}"><div class="invalid-feedback" id="b_phone-err"></div></div></div></div>
      ${slots.map((_, i) => pForm(i)).join('')}
      <div class="card card-body mb-3"><h6 class="fw-bold">Ringkasan Syarat &amp; Ketentuan</h6>${termsList()}
        <div class="form-check mt-3"><input class="form-check-input" type="checkbox" id="agree"><label class="form-check-label" for="agree">Saya menyatakan data yang saya isi adalah benar dan saya menyetujui Syarat &amp; Ketentuan Hanatatix</label><div class="invalid-feedback" id="agree-err"></div></div></div>
      <div class="d-flex gap-2 flex-wrap"><button type="button" class="btn btn-outline-light" id="back">Kembali</button><button class="btn btn-primary">Lanjut ke Review</button></div></form>`);
    $$('input[name=for]').forEach((r) => r.addEventListener('change', () => {
      $('#otherNote').classList.toggle('d-none', r.value !== 'other' || !r.checked);
      if (r.checked && r.value === 'self' && !$('#p0_name').value) $('#p0_name').value = $('#b_name').value;
    }));
    $('#back').addEventListener('click', stepTerms);
    $('#dataForm').addEventListener('submit', (e) => {
      e.preventDefault();
      const g = (id) => ($('#' + id)?.value ?? '').trim();
      const d = { ticketFor: $('input[name=for]:checked').value, booker: { name: g('b_name'), email: g('b_email'), phone: g('b_phone') },
        passengers: slots.map((_, i) => ({ name: g(`p${i}_name`), nik: g(`p${i}_nik`).replace(/\s/g, ''), phone: g(`p${i}_phone`), address: g(`p${i}_address`), dob: g(`p${i}_dob`), gender: g(`p${i}_gender`) })) };
      let ok = true; const seen = new Set();
      const mark = (id, msg) => { const el = $('#' + id), er = $('#' + id + '-err'); if (!el) return; el.classList.toggle('is-invalid', !!msg); er.textContent = msg || ''; if (msg) ok = false; };
      const chk = (id, fn, v) => { const r = fn(v); mark(id, r === true ? '' : r); };
      chk('b_name', V.name, d.booker.name); chk('b_email', V.email, d.booker.email); chk('b_phone', V.phone, d.booker.phone);
      d.passengers.forEach((x, i) => {
        chk(`p${i}_name`, V.name, x.name); chk(`p${i}_nik`, V.nik, x.nik);
        if (/^\d{16}$/.test(x.nik)) { if (seen.has(x.nik)) mark(`p${i}_nik`, 'NIK ini sudah dipakai penumpang lain di pesanan ini.'); seen.add(x.nik); }
        chk(`p${i}_phone`, V.phone, x.phone); chk(`p${i}_dob`, V.dob, x.dob); chk(`p${i}_gender`, V.gender, x.gender); chk(`p${i}_address`, V.address, x.address);
      });
      mark('agree', $('#agree').checked ? '' : 'Centang persetujuan untuk melanjutkan.');
      if (!ok) { $('.is-invalid')?.scrollIntoView({ behavior: 'smooth', block: 'center' }); return; }
      Object.assign(S, d);
      S.terms = { ...S.terms, formAcceptedAt: new Date().toISOString() };
      stepReview();
    });
  };

  // Langkah 4: Review
  const stepReview = () => {
    wrap(4, `<div class="card card-body mb-3"><div class="fw-bold">${esc(ev.title)}</div><div class="small text-secondary">${fmtDate(ev.date)} · ${esc(ev.venue)}, ${esc(ev.city)}</div></div>
      <div class="card card-body mb-3"><h6 class="fw-bold">Pemesan</h6><div>${esc(S.booker.name)} · ${esc(S.booker.email)} · ${esc(maskPhone(S.booker.phone.replace(/[\s-]/g, '')))}</div><div class="small text-secondary">Tiket untuk: ${S.ticketFor === 'self' ? 'diri sendiri' : 'orang lain'}</div></div>
      <div class="card mb-3"><div class="card-header fw-bold">Penumpang (${slots.length})</div><div class="table-responsive"><table class="table table-sm align-middle mb-0 small"><thead><tr><th>Nama</th><th>Tiket</th><th>NIK</th><th>Telepon</th><th>Umur</th></tr></thead><tbody>
        ${S.passengers.map((x, i) => `<tr><td>${esc(x.name)}</td><td>${esc(slots[i].name)}</td><td>${maskNik(x.nik)}</td><td>${esc(maskPhone(x.phone.replace(/[\s-]/g, '')))}</td><td>${ageOf(x.dob)}</td></tr>`).join('')}</tbody></table></div></div>
      ${summaryCard()}
      <div class="card card-body mb-3 small"><i class="bi bi-check-circle text-success"></i> Syarat &amp; Ketentuan v${S.terms.version} disetujui pada ${fmtDateTime(S.terms.acceptedAt)}</div>
      <div class="d-flex gap-2 flex-wrap"><button class="btn btn-outline-light" id="back">Ubah data</button><button class="btn btn-primary" id="next">Lanjut ke Pembayaran</button></div>`);
    $('#back').addEventListener('click', stepData); $('#next').addEventListener('click', stepPay);
  };

  // Langkah 5: Pembayaran (simulasi)
  const stepPay = () => {
    wrap(5, `${summaryCard()}<div class="card card-body"><h5 class="fw-bold">Metode Pembayaran</h5>
      ${[['qris', 'QRIS'], ['transfer_bank', 'Transfer Bank'], ['e_wallet', 'E-Wallet']].map(([v, l]) => `<div class="form-check mb-2"><input class="form-check-input" type="radio" name="m" id="m_${v}" value="${v}" ${S.method === v ? 'checked' : ''}><label class="form-check-label" for="m_${v}">${l}</label></div>`).join('')}
      <div class="alert alert-info small mt-3 mb-3">Ini <strong>simulasi</strong>: tidak ada uang sungguhan dan tidak ada pembayaran yang diproses.</div>
      <div id="payMsg" role="alert"></div>
      <div class="d-flex gap-2 flex-wrap"><button class="btn btn-outline-light" id="back">Kembali</button><button class="btn btn-primary" id="pay">Bayar ${rp(total)} (simulasi)</button></div></div>`);
    $('#back').addEventListener('click', stepReview);
    $('#pay').addEventListener('click', () => {
      S.method = $('input[name=m]:checked').value;
      if (lines.some((l) => remaining(l.t) < l.n)) { $('#payMsg').innerHTML = notice('danger', 'Stok tiket sudah berubah dan tidak mencukupi. Silakan pilih ulang.'); return; }
      const sold = store.get('sold', {}); lines.forEach((l) => { sold[l.t.id] = (sold[l.t.id] || 0) + l.n; }); store.set('sold', sold);
      const now = new Date(), ymd = now.toISOString().slice(0, 10).replace(/-/g, '');
      const order = {
        code: `HTX-${ymd}-${rand(6)}`, userEmail: user.email, eventSlug: ev.slug, eventTitle: ev.title,
        items: lines.map((l) => ({ name: l.t.name, price: l.t.price, qty: l.n })), subtotal, fee: ADMIN_FEE, total,
        method: S.method, status: 'paid', paidAt: now.toISOString(), ticketFor: S.ticketFor, booker: { name: S.booker.name, email: S.booker.email },
        terms: S.terms,
        passengers: S.passengers.map((x) => ({ name: x.name, nikMasked: maskNik(x.nik), phoneMasked: maskPhone(x.phone.replace(/[\s-]/g, '')), address: x.address, dob: x.dob, gender: x.gender })),
        tickets: slots.map((t, i) => ({ code: 'TKT-' + rand(8), passenger: i, type: t.name })),
      };
      store.set('orders', [order, ...store.get('orders', [])]);
      stepDone(order);
    });
  };

  // Langkah 6: Tiket terbit
  const stepDone = (o) => wrap(6, `${notice('success', `<strong>Pembayaran berhasil (simulasi).</strong> Pesanan <strong>${esc(o.code)}</strong> telah diterbitkan.`)}
    ${o.tickets.map((tk) => ticketCard(o, tk)).join('')}
    <div class="d-flex gap-2 flex-wrap"><a class="btn btn-primary" href="orders.html">Lihat Pesanan Saya</a><a class="btn btn-outline-light" href="events.html">Cari event lain</a></div>`);

  stepTerms();
};

pages.orders = () => {
  if (!auth.require()) return;
  const u = auth.user(), list = store.get('orders', []).filter((o) => o.userEmail === u.email);
  $('#app').innerHTML = `<div class="container py-4" style="max-width:900px"><div class="d-flex justify-content-between align-items-center mb-3"><h3 class="fw-bold mb-0">Pesanan Saya</h3>${list.length ? '<button class="btn btn-outline-light btn-sm" data-print>Cetak</button>' : ''}</div>
    ${list.length ? list.map((o) => `<div class="card mb-3"><div class="card-body">
      <div class="d-flex flex-wrap justify-content-between gap-2"><div><div class="fw-bold">${esc(o.eventTitle)}</div><div class="small text-secondary">${esc(o.code)} · ${fmtDateTime(o.paidAt)}</div></div>
        <div class="text-end"><span class="badge text-bg-success">Lunas</span><div class="fw-bold mt-1">${rp(o.total)}</div></div></div>
      <div class="small mt-2">${o.items.map((i) => `${esc(i.name)} × ${i.qty}`).join(', ')} · Tiket untuk: ${o.ticketFor === 'self' ? 'diri sendiri' : 'orang lain'}</div>
      <div class="small text-secondary">Syarat &amp; Ketentuan v${esc(o.terms?.version || '-')} disetujui ${o.terms?.acceptedAt ? fmtDateTime(o.terms.acceptedAt) : '-'}</div>
      <button class="btn btn-primary btn-sm mt-3" data-toggle="${esc(o.code)}">Lihat tiket</button>
      <div class="mt-3 d-none" id="t_${esc(o.code)}">${o.tickets.map((tk) => ticketCard(o, tk)).join('')}</div></div></div>`).join('')
      : `<div class="card card-body text-center py-5"><p class="mb-3">Belum ada pesanan.</p><a class="btn btn-primary mx-auto" href="events.html">Cari event</a></div>`}</div>`;
  $$('[data-toggle]').forEach((b) => b.addEventListener('click', () => $('#t_' + b.dataset.toggle).classList.toggle('d-none')));
  $('[data-print]')?.addEventListener('click', () => window.print());
};

pages.login = () => {
  const p = new URLSearchParams(location.search), next = safeNext(p.get('next'));
  if (auth.user()) { location.replace(next); return; }
  const reg = p.get('tab') === 'register';
  $('#app').innerHTML = `<div class="container py-5" style="max-width:460px"><div class="card card-body">
    <ul class="nav nav-pills mb-3 gap-2" role="tablist"><li class="nav-item"><button class="btn ${reg ? 'btn-outline-light' : 'btn-primary'}" id="tLogin" type="button">Login</button></li><li class="nav-item"><button class="btn ${reg ? 'btn-primary' : 'btn-outline-light'}" id="tReg" type="button">Daftar</button></li></ul>
    <div id="lmsg" role="alert"></div>
    <form id="fLogin" class="${reg ? 'd-none' : ''}" novalidate>
      <div class="mb-3"><label class="form-label" for="le">Email</label><input id="le" type="email" class="form-control" autocomplete="username" required></div>
      <div class="mb-3"><label class="form-label" for="lp">Password</label><input id="lp" type="password" class="form-control" autocomplete="current-password" required></div>
      <button class="btn btn-primary w-100">Masuk</button></form>
    <form id="fReg" class="${reg ? '' : 'd-none'}" novalidate>
      <div class="mb-3"><label class="form-label" for="rn">Nama lengkap</label><input id="rn" class="form-control" maxlength="100" autocomplete="name"></div>
      <div class="mb-3"><label class="form-label" for="re">Email</label><input id="re" type="email" class="form-control" maxlength="120" autocomplete="username"></div>
      <div class="mb-3"><label class="form-label" for="rp">Password</label><input id="rp" type="password" class="form-control" autocomplete="new-password"><div class="form-text">Minimal 8 karakter, mengandung huruf dan angka.</div></div>
      <button class="btn btn-primary w-100">Daftar</button></form>
    <p class="small text-secondary mt-3 mb-0">Mode demo: akun hanya tersimpan di browser ini. Jangan memakai password yang kamu pakai di tempat lain.</p></div></div>`;
  const show = (r) => { $('#fReg').classList.toggle('d-none', !r); $('#fLogin').classList.toggle('d-none', r); $('#tReg').className = 'btn ' + (r ? 'btn-primary' : 'btn-outline-light'); $('#tLogin').className = 'btn ' + (r ? 'btn-outline-light' : 'btn-primary'); $('#lmsg').innerHTML = ''; };
  $('#tLogin').addEventListener('click', () => show(false)); $('#tReg').addEventListener('click', () => show(true));
  $('#fLogin').addEventListener('submit', async (e) => {
    e.preventDefault();
    const err = await auth.login($('#le').value.trim().toLowerCase(), $('#lp').value);
    if (err) $('#lmsg').innerHTML = notice('danger', esc(err)); else location.href = next;
  });
  $('#fReg').addEventListener('submit', async (e) => {
    e.preventDefault();
    const name = $('#rn').value.trim(), email = $('#re').value.trim().toLowerCase(), pw = $('#rp').value;
    const bad = V.name(name) !== true ? V.name(name) : V.email(email) !== true ? V.email(email) : !(pw.length >= 8 && /[A-Za-z]/.test(pw) && /\d/.test(pw)) ? 'Password minimal 8 karakter dan mengandung huruf dan angka.' : null;
    if (bad) { $('#lmsg').innerHTML = notice('danger', esc(bad)); return; }
    const err = await auth.register(name, email, pw);
    if (err) $('#lmsg').innerHTML = notice('danger', esc(err)); else location.href = next;
  });
};

document.addEventListener('DOMContentLoaded', () => { layout(); pages[document.body.dataset.page]?.(); });
