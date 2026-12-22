/* SENERO Mini — كاشير مجاني من المتصفح
   البيانات على Supabase (لكل حساب جوجل بياناته بس، بالحماية RLS).
   ?demo=1 بيشغّله تجربة على المتصفح بس من غير دخول. */
(function () {
  'use strict';

  var SB_URL = 'https://uicgicmyjnbfmpojqvhq.supabase.co';
  var SB_KEY = 'sb_publishable_AElQjuUpeEsiDQv0zqRYdw_RNce7Ii6';
  var MAX_ITEMS = 30;
  var WA = '201205988194';
  function maxItems() { return S && S.shop && S.shop.max_items != null ? S.shop.max_items : MAX_ITEMS; }
  var COLORS = ['#3b9ad9', '#20b2aa', '#a8cf3a', '#f59e0b', '#e879a0', '#a78bfa', '#f87171', '#94a3b8'];
  var DEMO = /[?&]demo=1/.test(location.search) || location.protocol === 'file:';

  var $ = function (id) { return document.getElementById(id); };
  function el(tag, props, kids) {
    var e = document.createElement(tag);
    if (props) Object.keys(props).forEach(function (k) {
      if (k === 'text') e.textContent = props[k];
      else if (k === 'cls') e.className = props[k];
      else if (k === 'style') e.style.cssText = props[k];
      else if (k.slice(0, 2) === 'on') e.addEventListener(k.slice(2), props[k]);
      else e.setAttribute(k, props[k]);
    });
    (kids || []).forEach(function (c) { if (c != null) e.appendChild(typeof c === 'string' ? document.createTextNode(c) : c); });
    return e;
  }
  function cents(v) { return Math.round(Number(v) * 100); }
  function money(c) { return (c / 100).toFixed(2); }
  function parseNum(s) {
    s = String(s || '').trim().replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }).replace(/[٫,]/g, '.');
    if (!/^\d+(\.\d{1,2})?$/.test(s)) return NaN;
    return Number(s);
  }
  function show(node, on) { node.classList.toggle('hide', !on); }
  var toastT;
  function toast(t) { var n = $('toast'); n.textContent = t; show(n, true); clearTimeout(toastT); toastT = setTimeout(function () { show(n, false); }, 2600); }
  function fmtTime(d) {
    d = new Date(d);
    var p = function (n) { return (n < 10 ? '0' : '') + n; };
    return p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear() + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }
  function errText(e) {
    var m = (e && (e.message || e.error_description)) || String(e);
    var lm = m.match(/MINI_LIMIT_(\d+)/);
    if (lm) return 'وصلت لـ ' + lm[1] + ' صنف، وده الحد في النسخة المجانية. SENERO الكامل من غير حد.';
    var dm = m.match(/MINI_DAILY_(\d+)/);
    if (dm) return 'وصلت لحد ' + dm[1] + ' فاتورة النهارده في النسخة المجانية. كلّم SENERO على واتساب 01205988194 لو محتاج أكتر.';
    if (/MINI_BLOCKED/.test(m)) { if (S && S.shop) { S.shop.blocked = true; setTimeout(showBlocked, 0); } return 'الحساب ده موقوف. كلّم SENERO على واتساب 01205988194.'; }
    if (/Failed to fetch|NetworkError|network/i.test(m)) return 'مفيش إنترنت دلوقتي. اتأكد من النت وجرّب تاني، والفاتورة لسه موجودة.';
    if (/JWT|session|auth/i.test(m)) return 'الدخول خلص، اخرج وادخل تاني بحساب جوجل.';
    return 'حصلت مشكلة: ' + m;
  }

  /* ---------- البيانات ---------- */
  var api;
  if (DEMO) {
    var KEY = 'senero_mini_demo_v1';
    var load = function () { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
    var st = load();
    st.items = st.items || []; st.invoices = st.invoices || []; st.seq = st.seq || 1;
    var save = function () { localStorage.setItem(KEY, JSON.stringify(st)); };
    api = {
      user: function () { return Promise.resolve(st.user ? { email: 'demo@senero-mini' } : null); },
      signIn: function () { st.user = true; save(); return Promise.resolve(); },
      signOut: function () { localStorage.removeItem(KEY); return Promise.resolve(); },
      getShop: function () { return Promise.resolve(st.shop || null); },
      saveShop: function (s) { st.shop = Object.assign({ last_no: 0, blocked: false, max_items: 30, max_daily: 300 }, st.shop, s); save(); return Promise.resolve(st.shop); },
      touch: function () { return Promise.resolve(); },
      items: function () { return Promise.resolve(st.items.slice()); },
      addItem: function (it) {
        if (st.items.length >= MAX_ITEMS) return Promise.reject(new Error('MINI_LIMIT_' + MAX_ITEMS));
        it.id = st.seq++; st.items.push(it); save(); return Promise.resolve(it);
      },
      updateItem: function (id, it) { st.items = st.items.map(function (x) { return x.id === id ? Object.assign({}, x, it) : x; }); save(); return Promise.resolve(); },
      deleteItem: function (id) { st.items = st.items.filter(function (x) { return x.id !== id; }); save(); return Promise.resolve(); },
      addInvoice: function (inv) {
        var cut = Date.now() - 30 * 864e5;
        st.invoices = st.invoices.filter(function (x) { return new Date(x.created_at).getTime() >= cut; });
        st.shop.last_no++; inv.no = st.shop.last_no; inv.created_at = new Date().toISOString(); inv.id = st.seq++;
        st.invoices.unshift(inv); save(); return Promise.resolve(inv);
      },
      invoices: function () {
        var cut = Date.now() - 30 * 864e5;
        return Promise.resolve(st.invoices.filter(function (x) { return new Date(x.created_at).getTime() >= cut; }));
      }
    };
  } else {
    var sb = window.supabase.createClient(SB_URL, SB_KEY, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } });
    var uid = null;
    var chk = function (r) { if (r.error) throw r.error; return r.data; };
    api = {
      user: function () {
        return sb.auth.getSession().then(function (r) {
          var u = r.data && r.data.session && r.data.session.user;
          uid = u ? u.id : null; return u || null;
        });
      },
      signIn: function () {
        var back = location.origin + location.pathname;
        return sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: back, queryParams: { prompt: 'select_account' } } }).then(chk);
      },
      signOut: function () { return sb.auth.signOut(); },
      getShop: function () { return sb.from('mini_shops').select('*').eq('user_id', uid).maybeSingle().then(chk); },
      touch: function () { return sb.from('mini_shops').update({ last_seen: new Date().toISOString() }).eq('user_id', uid).then(function () {}, function () {}); },
      saveShop: function (s) {
        s = Object.assign({}, s, { user_id: uid, last_seen: new Date().toISOString() });
        return sb.from('mini_shops').upsert(s).select('*').single().then(chk);
      },
      items: function () { return sb.from('mini_items').select('id,name,price,barcode,group_name,color,sort').order('sort').order('id').then(chk); },
      addItem: function (it) { return sb.from('mini_items').insert(it).select('id,name,price,barcode,group_name,color,sort').single().then(chk); },
      updateItem: function (id, it) { return sb.from('mini_items').update(it).eq('id', id).then(chk); },
      deleteItem: function (id) { return sb.from('mini_items').delete().eq('id', id).then(chk); },
      addInvoice: function (inv) { return sb.from('mini_invoices').insert(inv).select('id,no,lines,total,paid,created_at').single().then(chk); },
      invoices: function () {
        var cut = new Date(Date.now() - 30 * 864e5).toISOString();
        return sb.from('mini_invoices').select('id,no,lines,total,paid,created_at').gte('created_at', cut).order('created_at', { ascending: false }).limit(1000).then(chk);
      }
    };
  }

  /* ---------- الحالة ---------- */
  var S = { user: null, shop: null, items: [], cart: [], sel: -1, group: '', last: null, editId: null, color: COLORS[0] };

  /* ---------- الدخول ---------- */
  function boot() {
    api.user().then(function (u) {
      S.user = u;
      if (!u) return showLogin();
      return api.getShop().then(function (shop) {
        if (!shop) return showSetup();
        S.shop = shop;
        if (shop.blocked) return showBlocked();
        api.touch();
        return api.items().then(function (items) { S.items = items || []; startApp(); });
      });
    }).catch(function (e) { showLogin(); loginErr(errText(e)); });
  }
  function loginErr(t) { var n = $('login-err'); n.textContent = t; show(n, !!t); }
  function showLogin() {
    ['v-sales', 'v-items', 'v-shop', 'tabs', 'who', 'logout'].forEach(function (i) { show($(i), false); });
    show($('v-login'), true); show($('c-google'), true); show($('c-setup'), false); show($('c-blocked'), false);
  }
  function showSetup() {
    showLogin(); show($('c-google'), false); show($('c-setup'), true);
    $('setup-email').textContent = '✓ دخلت باسم: ' + (S.user.email || '');
    $('s-phone').focus();
  }
  function showBlocked() {
    showLogin(); show($('c-google'), false); show($('c-setup'), false); show($('c-blocked'), true); show($('logout'), true);
    $('blocked-shop').textContent = (S.shop && S.shop.shop_name) || '';
  }
  $('google').addEventListener('click', function () {
    loginErr('');
    api.signIn().then(function () { if (DEMO) boot(); }).catch(function (e) { loginErr(errText(e)); });
  });
  $('c-setup').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var phone = $('s-phone').value.trim(), name = $('s-name').value.trim();
    var err = $('setup-err');
    if (!/^[+0-9 ]{8,20}$/.test(phone)) { err.textContent = 'اكتب رقم موبايل صحيح'; return show(err, true); }
    show(err, false);
    var b = ev.target.querySelector('button'); b.disabled = true;
    api.saveShop({ phone: phone, shop_name: name, email: S.user.email || null, footer: 'شكراً لزيارتكم ❤', paper: 80 })
      .then(function (shop) { S.shop = shop; return api.items(); })
      .then(function (items) { S.items = items || []; startApp(); })
      .catch(function (e) { err.textContent = errText(e); show(err, true); })
      .then(function () { b.disabled = false; });
  });
  $('logout').addEventListener('click', function () { api.signOut().then(function () { location.href = location.pathname + (DEMO ? '?demo=1' : ''); }); });

  /* ---------- التطبيق ---------- */
  function startApp() {
    if (window.__smart) window.__smart.start();
    show($('v-login'), false); show($('tabs'), true); show($('who'), true); show($('logout'), true);
    $('who').textContent = '👤 ' + S.shop.shop_name + (DEMO ? ' (تجربة)' : '');
    renderAll(); tab('sales');
  }
  function tab(name) {
    document.querySelectorAll('#tabs button').forEach(function (b) { b.setAttribute('aria-selected', b.dataset.tab === name); });
    document.body.classList.toggle('on-sales', name === 'sales'); if (name !== 'sales') document.body.classList.remove('cart-open');
    show($('v-sales'), name === 'sales'); show($('v-items'), name === 'items'); show($('v-shop'), name === 'shop');
    show($('v-hours'), name === 'hours'); if (name === 'hours' && window.__smart) window.__smart.openHours();
    if (name === 'sales') { renderSales(); focusScan(); }
    if (name === 'items') { renderItems(); }
    if (name === 'shop') { fillShop(); }
  }
  document.querySelectorAll('#tabs button').forEach(function (b) { b.addEventListener('click', function () { tab(b.dataset.tab); }); });
  function renderAll() { renderSales(); renderItems(); }

  /* ---------- البيع ---------- */
  function groups() {
    var g = [];
    S.items.forEach(function (i) { if (g.indexOf(i.group_name) < 0) g.push(i.group_name); });
    return g;
  }
  function filtered() {
    var q = $('scan').value.trim();
    return S.items.filter(function (i) {
      if (q && !/^\d+$/.test(q)) return i.name.indexOf(q) >= 0;
      return !S.group || i.group_name === S.group;
    });
  }
  function renderSales() {
    var gs = groups();
    if (S.group && gs.indexOf(S.group) < 0) S.group = '';
    var gb = $('groups'); gb.textContent = '';
    if (gs.length > 1) {
      gb.appendChild(el('button', { 'aria-pressed': !S.group, text: 'الكل', onclick: function () { S.group = ''; renderSales(); focusScan(); } }));
      gs.forEach(function (g) {
        gb.appendChild(el('button', { 'aria-pressed': S.group === g, text: g, onclick: function () { S.group = g; renderSales(); focusScan(); } }));
      });
    }
    show(gb, gs.length > 1);
    var grid = $('grid'); grid.textContent = '';
    var list = filtered();
    list.forEach(function (it) {
      var inCart = S.cart.filter(function (c) { return c.id === it.id; })[0];
      grid.appendChild(el('button', { cls: 't', style: 'background:' + it.color, title: it.name, onclick: function () { addToCart(it, 1); } }, [
        inCart ? el('span', { cls: 'q', text: String(inCart.qty) }) : null,
        el('span', { cls: 'nm', text: it.name }),
        el('span', { cls: 'p', text: money(cents(it.price)) })
      ]));
    });
    if (!S.items.length) grid.appendChild(el('div', { cls: 'empty', text: 'لسه مفيش أصناف. دوس «＋ صنف جديد» وضيف أول صنف.' }));
    else if (!list.length) grid.appendChild(el('div', { cls: 'empty', text: 'مفيش صنف بالاسم ده' }));
    if (S.items.length < maxItems()) grid.appendChild(el('button', { cls: 't add', text: '＋ صنف جديد', onclick: function () { tab('items'); $('i-name').focus(); } }));
    $('count').textContent = S.items.length + ' من ' + maxItems() + ' صنف';
    renderCart();
  }
  function addToCart(it, q) {
    var pn = padNum(); if (pn !== null && q === 1) { q = pn; S.pad = ''; renderPad(); }
    var i = -1;
    S.cart.forEach(function (c, k) { if (c.id === it.id) i = k; });
    if (i < 0) { S.cart.push({ id: it.id, name: it.name, price: cents(it.price), qty: q }); i = S.cart.length - 1; }
    else S.cart[i].qty = Math.round((S.cart[i].qty + q) * 1000) / 1000;
    S.sel = i;
    msg('✓ اتضاف: ' + it.name + ' ' + money(cents(it.price)), 'good');
    renderSales();
    var r = $('rows').querySelectorAll('.r')[i]; if (r) r.scrollIntoView({ block: 'nearest' });
  }
  function msg(t, kind) { var m = $('msg'); m.textContent = t; m.className = 'msg' + (kind ? ' ' + kind : ''); }
  function totals() {
    var t = 0, n = 0;
    S.cart.forEach(function (c) { t += Math.round(c.price * c.qty); n += c.qty; });
    n = Math.round(n * 1000) / 1000;
    return { total: t, pieces: n };
  }
  function renderCart() {
    var rows = $('rows'); rows.textContent = '';
    rows.appendChild(el('div', { cls: 'hd' }, [el('span', { text: 'الصنف' }), el('span', { cls: 'pr', text: 'السعر' }), el('span', { text: 'الكمية', style: 'text-align:center' }), el('span', { text: 'الإجمالي' }), el('span')]));
    S.cart.forEach(function (c, k) {
      rows.appendChild(el('div', { cls: 'r' + (k === S.sel ? ' sel' : ''), onclick: function () { S.sel = k; renderCart(); focusScan(); } }, [
        el('span', { cls: 'nm', text: c.name }),
        el('span', { cls: 'pr', text: money(c.price) }),
        el('span', { cls: 'qty' }, [
          el('button', { text: '+', 'aria-label': 'زوّد', onclick: function (e) { e.stopPropagation(); c.qty = Math.round((c.qty + 1) * 1000) / 1000; S.sel = k; renderSales(); focusScan(); } }),
          el('span', { text: String(c.qty) }),
          el('button', { text: '−', 'aria-label': 'قلّل', onclick: function (e) { e.stopPropagation(); if (c.qty > 1) c.qty = Math.round((c.qty - 1) * 1000) / 1000; else removeAt(k); S.sel = Math.min(k, S.cart.length - 1); renderSales(); focusScan(); } })
        ]),
        el('span', { cls: 's', text: money(Math.round(c.price * c.qty)) }),
        el('button', { cls: 'x', text: 'ⓧ', 'aria-label': 'شيل الصنف', onclick: function (e) { e.stopPropagation(); removeAt(k); renderSales(); focusScan(); } })
      ]));
    });
    var t = totals();
    $('total').textContent = money(t.total);
    $('mc-t').textContent = money(t.total);
    $('mc-l').textContent = document.body.classList.contains('cart-open') ? '▼ الأصناف' : '🧾 الفاتورة' + (t.pieces ? ' (' + t.pieces + ')' : '');
    $('pieces').textContent = 'الإجمالي' + (t.pieces ? ' · ' + (t.pieces === 1 ? 'قطعة واحدة' : t.pieces === 2 ? 'قطعتين' : t.pieces % 1 ? t.pieces + ' كمية' : t.pieces + (t.pieces > 10 ? ' قطعة' : ' قطع')) : '');
    $('inv-title').textContent = 'فاتورة رقم ' + ((S.shop && S.shop.last_no || 0) + 1);
    updChange();
  }
  function removeAt(k) { S.cart.splice(k, 1); if (S.sel >= S.cart.length) S.sel = S.cart.length - 1; }
  function paidCents() {
    var v = $('paid').value.trim();
    if (!v) return null;
    var n = parseNum(v); return isNaN(n) ? NaN : cents(n);
  }
  function updChange() {
    var t = totals().total, p = paidCents(), ch = $('change');
    if (p === null) { ch.textContent = '0.00'; ch.className = ''; }
    else if (isNaN(p)) { ch.textContent = '؟'; ch.className = 'neg'; }
    else { ch.textContent = money(p - t); ch.className = p < t ? 'neg' : ''; }
    $('b-pay').disabled = !S.cart.length || isNaN(p) || (p !== null && p < t) || S.busy;
  }
  $('paid').addEventListener('input', updChange);
  $('paid').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); pay(); } });
  /* لوحة الأرقام: الرقم للصنف الجاي، أو المدفوع */
  S.pad = '';
  function padNum() {
    if (!S.pad) return null;
    var m = S.pad.match(/^(\d*\.?\d*)([½¼¾])?$/);
    if (!m) return null;
    var n = m[1] && m[1] !== '.' ? Number(m[1]) : 0;
    if (m[2]) n += { '½': 0.5, '¼': 0.25, '¾': 0.75 }[m[2]];
    return n > 0 ? Math.round(n * 1000) / 1000 : null;
  }
  function renderPad() { $('pad-v').textContent = S.pad; }
  $('keys').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var k = b.dataset.k, s = S.pad.replace(/[½¼¾]$/, '');
    if (k === 'del') S.pad = S.pad.slice(0, -1);
    else if ('½¼¾'.indexOf(k) >= 0) S.pad = (s.indexOf('.') >= 0 ? s.split('.')[0] : s) + k;
    else if (k === '.') { if (S.pad.indexOf('.') < 0 && !/[½¼¾]/.test(S.pad)) S.pad = (S.pad || '0') + '.'; }
    else if (!/[½¼¾]$/.test(S.pad) && S.pad.length < 8) S.pad += k;
    renderPad(); focusScan();
  });
  $('k-paid').addEventListener('click', function () {
    var n = padNum();
    if (n === null) { msg('اكتب المبلغ اللي الزبون دفعه بالأرقام وبعدين دوس «المدفوع»', 'bad'); return focusScan(); }
    $('paid').value = String(n); S.pad = ''; renderPad(); updChange(); focusScan();
  });

  function focusScan() {
    if ($('v-sales').classList.contains('hide')) return;
    var a = document.activeElement;
    if (a && a.id === 'paid') return;
    if ($('d-hist').open) return;
    if (window.matchMedia && matchMedia('(pointer: coarse)').matches) return;
    $('scan').focus();
  }
  $('scan').addEventListener('input', function () { renderSales(); });
  $('scan').addEventListener('keydown', function (e) {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    var raw = $('scan').value.trim();
    if (!raw) { if (S.cart.length) $('paid').focus(); return; }
    var q = 1, m = raw.match(/^(\d{1,3})\s*[*×xX]\s*(.+)$/);
    if (m) { q = Number(m[1]) || 1; raw = m[2].trim(); }
    var hit = S.items.filter(function (i) { return i.barcode && i.barcode === raw; })[0]
      || S.items.filter(function (i) { return i.name === raw; })[0];
    if (!hit) {
      var f = S.items.filter(function (i) { return i.name.indexOf(raw) >= 0; });
      if (f.length === 1) hit = f[0];
    }
    $('scan').value = '';
    if (hit) { addToCart(hit, q); }
    else { msg('✕ مش لاقي صنف بالباركود ده: ' + raw + ' — ضيفه من «أصنافي»', 'bad'); renderSales(); }
  });
  document.addEventListener('click', function (e) {
    if (e.target.closest('input,select,textarea,dialog,a')) return;
    setTimeout(focusScan, 0);
  });
  document.addEventListener('keydown', function (e) {
    if ($('v-sales').classList.contains('hide') || $('d-hist').open) return;
    if (e.key === 'F9') { e.preventDefault(); pay(); }
    else if (e.key === 'Escape') { e.preventDefault(); clearCart(); }
  });
  function clearCart() { S.cart = []; S.sel = -1; S.pad = ''; renderPad(); $('paid').value = ''; $('scan').value = ''; msg('جاهز للبيع'); renderSales(); focusScan(); }
  $('b-clear').addEventListener('click', clearCart);
  function cartOpen(on) {
    document.body.classList.toggle('cart-open', on);
    $('b-cart').setAttribute('aria-expanded', on); renderCart();
    if (on) $('v-sales').querySelector('.inv').scrollTop = 0;
  }
  $('b-cart').addEventListener('click', function () { cartOpen(!document.body.classList.contains('cart-open')); });

  function pay() {
    var t = totals().total, p = paidCents();
    if (!S.cart.length || S.busy) return;
    if (isNaN(p)) { msg('✕ المبلغ المدفوع مكتوب غلط', 'bad'); return; }
    if (p === null) p = t;
    if (p < t) { msg('✕ المدفوع أقل من الإجمالي', 'bad'); return; }
    S.busy = true; updChange(); msg('… بيتحفظ');
    var lines = S.cart.map(function (c) { return { n: c.name, p: c.price / 100, q: c.qty }; });
    api.addInvoice({ lines: lines, total: t / 100, paid: p / 100 }).then(function (inv) {
      S.shop.last_no = inv.no; S.last = inv;
      printReceipt(inv);
      S.cart = []; S.sel = -1; S.pad = ''; renderPad(); $('paid').value = ''; document.body.classList.remove('cart-open');
      msg('✓ اتحفظت فاتورة رقم ' + inv.no + (p > t ? ' · الباقي ' + money(p - t) : ''), 'good');
      if (window.__smart) window.__smart.afterPay(inv);
    }).catch(function (e) { msg('✕ ' + errText(e), 'bad'); })
      .then(function () { S.busy = false; renderSales(); focusScan(); });
  }
  $('b-pay').addEventListener('click', pay);

  /* ---------- الإيصال ---------- */
  function printReceipt(inv, test) {
    var sh = S.shop, r = $('receipt');
    r.className = sh.paper == 58 ? 'w58' : 'w80';
    r.textContent = '';
    r.appendChild(el('div', { cls: 'c shop', text: sh.shop_name }));
    if (sh.address) r.appendChild(el('div', { cls: 'c', text: sh.address }));
    if (sh.shop_phone) r.appendChild(el('div', { cls: 'c', text: '📞 ' + sh.shop_phone }));
    r.appendChild(el('div', { cls: 'dash' }));
    r.appendChild(el('div', { cls: 'row' }, [el('span', { text: test ? 'إيصال تجربة' : 'فاتورة رقم ' + inv.no }), el('span', { text: fmtTime(inv.created_at) })]));
    r.appendChild(el('div', { cls: 'dash' }));
    var tb = el('tbody');
    inv.lines.forEach(function (l) {
      tb.appendChild(el('tr', null, [el('td', { text: l.n }), el('td', { text: String(l.q) }), el('td', { text: money(Math.round(cents(l.p) * l.q)) })]));
    });
    r.appendChild(el('table', null, [el('thead', null, [el('tr', null, [el('th', { text: 'الصنف' }), el('th', { text: 'كمية' }), el('th', { text: 'المبلغ' })])]), tb]));
    r.appendChild(el('div', { cls: 'dash' }));
    var tot = cents(inv.total), pd = cents(inv.paid);
    r.appendChild(el('div', { cls: 'row big' }, [el('span', { text: 'الإجمالي' }), el('span', { text: money(tot) })]));
    if (pd !== tot) {
      r.appendChild(el('div', { cls: 'row' }, [el('span', { text: 'المدفوع' }), el('span', { text: money(pd) })]));
      r.appendChild(el('div', { cls: 'row' }, [el('span', { text: 'الباقي' }), el('span', { text: money(pd - tot) })]));
    }
    r.appendChild(el('div', { cls: 'dash' }));
    if (sh.footer) r.appendChild(el('div', { cls: 'c', style: 'font-weight:800', text: sh.footer }));
    r.appendChild(el('div', { cls: 'mini', text: 'برنامج كاشير مجاني من SENERO · senero-pos.github.io' }));
    if (!window.__noPrint) window.print();
  }

  /* ---------- الفواتير ---------- */
  $('b-hist').addEventListener('click', function () {
    var tb = $('h-rows'); tb.textContent = '';
    tb.appendChild(el('tr', null, [el('td', { colspan: '4', text: '… بيحمّل' })]));
    $('d-hist').showModal();
    api.invoices().then(function (list) {
      tb.textContent = '';
      if (!list.length) tb.appendChild(el('tr', null, [el('td', { colspan: '4', text: 'مفيش فواتير في آخر 30 يوم' })]));
      list.forEach(function (inv) {
        tb.appendChild(el('tr', null, [
          el('td', { text: String(inv.no) }), el('td', { text: fmtTime(inv.created_at) }), el('td', { text: money(cents(inv.total)) }),
          el('td', { cls: 'act' }, [el('button', { text: '🖨️ اطبع تاني', onclick: function () { printReceipt(inv); } })])
        ]));
      });
    }).catch(function (e) { tb.textContent = ''; tb.appendChild(el('tr', null, [el('td', { colspan: '4', text: errText(e) })])); });
  });
  $('d-close').addEventListener('click', function () { $('d-hist').close(); });
  $('d-hist').addEventListener('close', function () { focusScan(); });

  /* ---------- أصنافي ---------- */
  function renderCols() {
    var box = $('cols'); box.textContent = '';
    COLORS.forEach(function (c) {
      box.appendChild(el('button', { type: 'button', style: 'background:' + c, 'aria-label': 'لون', 'aria-pressed': S.color === c, onclick: function () { S.color = c; renderCols(); prev(); } }));
    });
  }
  function prev() {
    var p = $('prev'); p.style.background = S.color;
    p.querySelector('.nm').textContent = $('i-name').value || 'اسم الصنف';
    var n = parseNum($('i-price').value); p.querySelector('.p').textContent = isNaN(n) ? '0.00' : n.toFixed(2);
  }
  ['i-name', 'i-price'].forEach(function (i) { $(i).addEventListener('input', prev); });
  $('i-code').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('i-price').focus(); } });
  function itemErr(t) { var n = $('item-err'); n.textContent = t || ''; show(n, !!t); }
  function resetForm() {
    S.editId = null; $('f-item').reset(); $('f-title').textContent = '＋ صنف جديد'; show($('i-cancel'), false);
    var gs = groups(); $('i-group').value = gs[gs.length - 1] || '';
    S.color = COLORS[S.items.length % COLORS.length]; renderCols(); prev(); itemErr('');
  }
  function renderItems() {
    var gl = $('glist'); gl.textContent = '';
    groups().forEach(function (g) { gl.appendChild(el('option', { value: g })); });
    $('i-count').textContent = S.items.length + ' من ' + maxItems() + ' صنف';
    $('i-meter').style.width = Math.round(S.items.length / Math.max(1, maxItems()) * 100) + '%';
    var tb = $('i-rows'); tb.textContent = '';
    if (!S.items.length) tb.appendChild(el('tr', null, [el('td', { colspan: '5', text: 'لسه مفيش أصناف. اكتب أول صنف في الخانة اللي على اليمين.' })]));
    S.items.forEach(function (it) {
      tb.appendChild(el('tr', null, [
        el('td', null, [el('span', { cls: 'dot', style: 'background:' + it.color }), it.name]),
        el('td', { text: it.group_name }),
        el('td', { cls: 'code', text: it.barcode || '—' }),
        el('td', { text: money(cents(it.price)) }),
        el('td', { cls: 'act' }, [
          el('button', { text: 'تعديل', onclick: function () { editItem(it); } }),
          el('button', { cls: 'del', text: 'حذف', onclick: function () { delItem(it); } })
        ])
      ]));
    });
    if (!S.editId) resetForm();
  }
  function editItem(it) {
    S.editId = it.id; $('f-title').textContent = '✎ تعديل: ' + it.name; show($('i-cancel'), true);
    $('i-name').value = it.name; $('i-code').value = it.barcode || ''; $('i-price').value = Number(it.price);
    $('i-group').value = it.group_name; S.color = it.color; renderCols(); prev(); itemErr(''); $('i-name').focus();
  }
  function delItem(it) {
    if (!confirm('تمسح «' + it.name + '»؟')) return;
    api.deleteItem(it.id).then(function () {
      S.items = S.items.filter(function (x) { return x.id !== it.id; });
      S.cart = S.cart.filter(function (c) { return c.id !== it.id; });
      if (S.editId === it.id) S.editId = null;
      renderAll(); toast('اتمسح ' + it.name);
    }).catch(function (e) { itemErr(errText(e)); });
  }
  $('i-cancel').addEventListener('click', resetForm);
  $('f-item').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var name = $('i-name').value.trim(), code = $('i-code').value.trim(), price = parseNum($('i-price').value);
    var grp = $('i-group').value.trim() || 'عام';
    if (!name) return itemErr('اكتب اسم الصنف');
    if (isNaN(price)) return itemErr('اكتب السعر أرقام بس، زي 15 أو 12.50');
    if (code && !/^[0-9A-Za-z\-]{1,32}$/.test(code)) return itemErr('الباركود أرقام وحروف إنجليزي بس');
    var dupe = code && S.items.filter(function (i) { return i.barcode === code && i.id !== S.editId; })[0];
    if (dupe) return itemErr('الباركود ده متسجّل قبل كده على «' + dupe.name + '»');
    if (!S.editId && S.items.length >= maxItems()) return itemErr('وصلت لـ ' + maxItems() + ' صنف، وده الحد في النسخة المجانية. SENERO الكامل من غير حد.');
    var data = { name: name, price: price, barcode: code || null, group_name: grp, color: S.color };
    var b = $('i-save'); b.disabled = true;
    var p = S.editId
      ? api.updateItem(S.editId, data).then(function () { var id = S.editId; S.items = S.items.map(function (x) { return x.id === id ? Object.assign({}, x, data) : x; }); S.cart.forEach(function (c) { if (c.id === id) { c.name = name; c.price = cents(price); } }); })
      : api.addItem(Object.assign({ sort: S.items.length }, data)).then(function (it) { S.items.push(it); });
    p.then(function () { toast('✓ اتحفظ ' + name); S.editId = null; renderAll(); $('i-name').focus(); })
      .catch(function (e) { itemErr(errText(e)); })
      .then(function () { b.disabled = false; });
  });

  /* ---------- بيانات المحل ---------- */
  function fillShop() {
    var s = S.shop;
    $('p-name').value = s.shop_name || ''; $('p-addr').value = s.address || ''; $('p-tel').value = s.shop_phone || '';
    $('p-foot').value = s.footer || ''; $('p-paper').value = String(s.paper || 80); $('p-phone').value = s.phone || '';
    show($('shop-err'), false);
  }
  $('f-shop').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var err = $('shop-err');
    var phone = $('p-phone').value.trim();
    if (!/^[+0-9 ]{8,20}$/.test(phone)) { err.textContent = 'اكتب رقم موبايل صحيح'; return show(err, true); }
    api.saveShop({
      shop_name: $('p-name').value.trim(), address: $('p-addr').value.trim() || null, shop_phone: $('p-tel').value.trim() || null,
      footer: $('p-foot').value.trim() || null, paper: Number($('p-paper').value), phone: phone, email: S.shop.email || (S.user && S.user.email) || null
    }).then(function (shop) {
      S.shop = Object.assign(S.shop, shop); $('who').textContent = '👤 ' + S.shop.shop_name + (DEMO ? ' (تجربة)' : '');
      show(err, false); toast('✓ اتحفظت بيانات المحل');
    }).catch(function (e) { err.textContent = errText(e); show(err, true); });
  });
  $('p-test').addEventListener('click', function () {
    printReceipt({ no: 0, created_at: new Date().toISOString(), total: 45, paid: 50, lines: [{ n: 'شاي', p: 15, q: 2 }, { n: 'قهوة', p: 15, q: 1 }] }, true);
  });

  /* ---------- الساعة ---------- */
  function tick() { $('clock').textContent = fmtTime(new Date()); }
  tick(); setInterval(tick, 20000);

  window.__mini = { S: S, api: api, tab: tab, sb: DEMO ? null : sb, uid: function () { return uid; } };
  boot();
})();
