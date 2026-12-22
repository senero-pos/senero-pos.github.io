/* SENERO Mini الذكي — زرار الزبون بعد الدفع، والطقس فوق، وتقرير "كل صنف بالساعة".
   كله ورا مفتاح واحد مقفول من الأصل. وهو مقفول: مفيش طلب ولا عنصر بيظهر، والكاشير زي ما هو بالظبط.
   أي مشكلة هنا بتتبلع: البيع مبيستناش أي حاجة من الملف ده.
   البيانات في جدولين جداد (Supabase-mini-smart.sql). لو الملف ده لسه ما اتشغلش على Supabase: الذكي بيفضل مقفول. */
(function () {
  'use strict';

  var CITIES = [
    ['cairo', 'القاهرة', 30.0444, 31.2357], ['giza', 'الجيزة', 30.0131, 31.2089], ['alexandria', 'الإسكندرية', 31.2001, 29.9187],
    ['qalyubia', 'القليوبية', 30.4591, 31.1857], ['dakahlia', 'الدقهلية', 31.0409, 31.3785], ['sharqia', 'الشرقية', 30.5877, 31.502],
    ['gharbia', 'الغربية', 30.7865, 31.0004], ['monufia', 'المنوفية', 30.5526, 31.009], ['beheira', 'البحيرة', 31.0341, 30.4682],
    ['kafrelsheikh', 'كفر الشيخ', 31.1117, 30.9399], ['damietta', 'دمياط', 31.4165, 31.8133], ['portsaid', 'بورسعيد', 31.2653, 32.3019],
    ['ismailia', 'الإسماعيلية', 30.5965, 32.2715], ['suez', 'السويس', 29.9668, 32.5498], ['northsinai', 'شمال سيناء', 31.1316, 33.7984],
    ['southsinai', 'جنوب سيناء', 28.241, 33.6222], ['redsea', 'البحر الأحمر', 27.2579, 33.8116], ['matrouh', 'مطروح', 31.3543, 27.2373],
    ['newvalley', 'الوادي الجديد', 25.439, 30.5586], ['fayoum', 'الفيوم', 29.3084, 30.8428], ['benisuef', 'بني سويف', 29.0661, 31.0994],
    ['minya', 'المنيا', 28.1099, 30.7503], ['assiut', 'أسيوط', 27.1809, 31.1837], ['sohag', 'سوهاج', 26.5591, 31.6957],
    ['qena', 'قنا', 26.1551, 32.716], ['luxor', 'الأقصر', 25.6872, 32.6396], ['aswan', 'أسوان', 24.0889, 32.8998]];
  // نفس الترتيب والألوان اللي في البرنامج الكبير (1 راجل شاب ... 5 طفل، 0 تخطّي)
  var KINDS = [[1, 'راجل شاب', '👨', '#2563eb'], [2, 'راجل كبير', '👴', '#1e3a8a'], [3, 'ست شابة', '👩', '#db2777'],
               [4, 'ست كبيرة', '👵', '#9d174d'], [5, 'طفل', '🧒', '#059669'], [0, 'تخطّي', '⏭', '#475569']];
  var KIND_NAME = { 1: 'راجل شاب', 2: 'راجل كبير', 3: 'ست شابة', 4: 'ست كبيرة', 5: 'طفل' };
  var AUTO_CLOSE = 8000, DAY_START = 5;
  var DEFAULTS = { enabled: false, customer: 'optional', weather: true, city: 'cairo' };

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
  function show(n, on) { if (n) n.classList.toggle('hide', !on); }
  function city(id) { return CITIES.filter(function (c) { return c[0] === id; })[0] || CITIES[0]; }
  function hourText(h) { h = (h + 24) % 24; return (h % 12 === 0 ? 12 : h % 12) + (h < 12 ? 'ص' : 'م'); }
  function num(v) { return Math.round(v * 10) / 10; }

  /* ---------- البيانات (Supabase أو التجربة على المتصفح) ---------- */
  var DEMO_KEY = 'senero_mini_smart_demo_v1';
  function demoLoad() { try { return JSON.parse(localStorage.getItem(DEMO_KEY)) || {}; } catch (e) { return {}; } }
  function demoSave(d) { localStorage.setItem(DEMO_KEY, JSON.stringify(d)); }
  function core() { return window.__mini || {}; }
  function isDemo() { return !core().sb; }
  var data = {
    getConfig: function () {
      if (isDemo()) return Promise.resolve(demoLoad().config || null);
      var m = core();
      return m.sb.from('mini_smart').select('enabled,customer,weather,city').eq('user_id', m.uid()).maybeSingle()
        .then(function (r) { if (r.error) throw r.error; return r.data; });
    },
    saveConfig: function (c) {
      if (isDemo()) { var d = demoLoad(); d.config = c; demoSave(d); return Promise.resolve(); }
      var m = core();
      return m.sb.from('mini_smart').upsert({ user_id: m.uid(), enabled: c.enabled, customer: c.customer, weather: c.weather, city: c.city, updated_at: new Date().toISOString() })
        .then(function (r) { if (r.error) throw r.error; });
    },
    saveCustomer: function (invoiceId, kind) {
      if (isDemo()) { var d = demoLoad(); d.customers = d.customers || {}; d.customers[invoiceId] = kind; demoSave(d); return Promise.resolve(); }
      return core().sb.from('mini_invoice_customers').upsert({ invoice_id: invoiceId, kind: kind })
        .then(function (r) { if (r.error) throw r.error; });
    },
    /* الفواتير من يوم معين (صفحات 1000 لحد 5000) ومعاها نوع الزبون */
    sales: function (since) {
      if (isDemo()) {
        var d = demoLoad(), cust = d.customers || {};
        return core().api.invoices().then(function (list) {
          return list.filter(function (x) { return new Date(x.created_at) >= since; })
            .map(function (x) { return { at: new Date(x.created_at), lines: x.lines, kind: cust[x.id] }; });
        });
      }
      var sb = core().sb, out = [], iso = since.toISOString();
      function page(from) {
        return sb.from('mini_invoices').select('id,lines,created_at').gte('created_at', iso).order('created_at').range(from, from + 999)
          .then(function (r) {
            if (r.error) throw r.error;
            out = out.concat(r.data || []);
            return (r.data || []).length === 1000 && out.length < 5000 ? page(from + 1000) : null;
          });
      }
      return page(0).then(function () {
        return sb.from('mini_invoice_customers').select('invoice_id,kind').gte('created_at', iso).limit(5000)
          .then(function (r) { return r.error ? [] : (r.data || []); }, function () { return []; });
      }).then(function (cs) {
        var k = {}; cs.forEach(function (c) { k[c.invoice_id] = c.kind; });
        return out.map(function (x) { return { at: new Date(x.created_at), lines: x.lines, kind: k[x.id] }; });
      });
    }
  };

  /* ---------- الإعدادات ---------- */
  var C = Object.assign({}, DEFAULTS), ready = false, serverMissing = false;

  function start() {
    buildCard();
    data.getConfig().then(function (c) {
      C = Object.assign({}, DEFAULTS, c || {}); serverMissing = false;
    }, function () {
      C = Object.assign({}, DEFAULTS); serverMissing = !isDemo();
    }).then(function () { ready = true; apply(); });
  }

  function save(change) {
    var next = Object.assign({}, C, change);
    var before = C; C = next; apply();
    data.saveConfig(next).catch(function () {
      C = before; apply();
      cardMsg(serverMissing || !isDemo() ? 'متحفظش. اتأكد من النت، ولو أول مرة لازم SENERO يشغّل تحديث السيرفر.' : 'متحفظش.');
    });
  }

  function cardMsg(t) { var n = $('sm-msg'); if (!n) return; n.textContent = t || ''; show(n, !!t); }

  function buildCard() {
    if ($('sm-card')) return;
    // تحت نصايح الطباعة (في نفس العمود) عشان كارت بيانات المحل يفضل زي ما هو
    var cards = document.querySelectorAll('#v-shop > .card'), host = cards[cards.length - 1]; if (!host) return;
    var sel = el('select', { cls: 'in', id: 'sm-city', onchange: function () { save({ city: this.value }); } },
      CITIES.map(function (c) { return el('option', { value: c[0], text: c[1] }); }));
    var card = el('div', { cls: 'card sm-card', id: 'sm-card' }, [
      el('div', { cls: 'ch' }, [el('span', { text: '✦ SENERO الذكي' }), el('small', { text: 'مقفول من الأصل' })]),
      el('div', { cls: 'bd' }, [
        el('p', { cls: 'note', text: 'سؤال «الزبون ده؟» بعد الدفع، والطقس فوق، وتقرير كل صنف بيتباع كام في كل ساعة. لو مقفول البرنامج زي ما هو بالظبط.' }),
        el('button', { type: 'button', cls: 'sm-master', id: 'sm-master', onclick: function () { save({ enabled: !C.enabled }); } }),
        el('div', { cls: 'sm-parts' }, [
          el('button', { type: 'button', id: 'sm-key', onclick: function () { save({ customer: C.customer === 'off' ? 'optional' : 'off' }); } }),
          el('button', { type: 'button', id: 'sm-weather', onclick: function () { save({ weather: !C.weather }); } })
        ]),
        el('label', { 'for': 'sm-city', text: 'مدينة المحل (عشان الطقس)' }), sel,
        el('p', { cls: 'note', style: 'margin-top:6px', text: 'الطقس من MET Norway. سؤال الزبون بيتقفل لوحده بعد 8 ثواني لو محدش داس.' }),
        el('div', { cls: 'err hide', id: 'sm-msg' })
      ])
    ]);
    host.appendChild(card);
  }

  function part(b, title, on, onText) {
    b.textContent = title + ' · ' + (on ? '✓ ' + onText : '✕ مقفول');
    b.setAttribute('aria-pressed', on && C.enabled);
    b.disabled = !C.enabled;
  }

  function apply() {
    var m = $('sm-master');
    if (m) {
      m.textContent = C.enabled ? '✓ شغّال (دوس عشان تقفله)' : 'مقفول (دوس عشان تشغّله)';
      m.setAttribute('aria-pressed', C.enabled);
      part($('sm-key'), 'سؤال الزبون', C.customer !== 'off', 'اختياري');
      part($('sm-weather'), 'الطقس', C.weather, 'شغّال');
      $('sm-city').value = city(C.city)[0];
      $('sm-city').disabled = !C.enabled;
      cardMsg(serverMissing ? 'الذكي محتاج تحديث على السيرفر الأول (من SENERO). لحد ما يتعمل، البرنامج شغال عادي.' : '');
      m.disabled = serverMissing;
    }
    show($('tab-hours'), ready && C.enabled);
    if (!(ready && C.enabled) && $('v-hours') && !$('v-hours').classList.contains('hide') && core().tab) core().tab('sales');
    weather();
  }

  /* ---------- الطقس ---------- */
  var wTimer = null;
  function weather() {
    var chip = $('sm-weather-chip');
    clearTimeout(wTimer);
    if (!chip) return;
    if (!(ready && C.enabled && C.weather)) { show(chip, false); return; }
    var c = city(C.city), key = 'senero_mini_wx_' + c[0], cached = null;
    try { cached = JSON.parse(localStorage.getItem(key)); } catch (e) { cached = null; }
    var paint = function (series) { chip.textContent = describe(series, c); show(chip, !!chip.textContent); };
    if (cached && Date.now() - cached.at < 3600e3) paint(cached.series);
    else {
      if (cached) paint(cached.series);
      fetch('https://api.met.no/weatherapi/locationforecast/2.0/compact?lat=' + c[2] + '&lon=' + c[3])
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (j) {
          var series = j.properties.timeseries.slice(0, 30).map(function (t) {
            var n1 = t.data.next_1_hours || {};
            return { t: t.time, temp: t.data.instant.details.air_temperature, code: n1.summary && n1.summary.symbol_code || '',
                     rain: n1.details && n1.details.precipitation_amount || 0 };
          });
          localStorage.setItem(key, JSON.stringify({ at: Date.now(), series: series }));
          paint(series);
        }).catch(function () { /* من غير نت: الكورة بتستخبى والبيع عادي */ });
    }
    wTimer = setTimeout(weather, 10 * 60e3);
  }
  function describe(series, c) {
    if (!series || !series.length) return '';
    var now = Date.now();
    var cur = series.filter(function (s) { return new Date(s.t).getTime() <= now; }).pop() || series[0];
    if (now - new Date(cur.t).getTime() > 3 * 3600e3) return '';
    var rainy = function (s) { return s.rain >= 0.2 || /rain|sleet|snow|thunder/.test(s.code); };
    var hour = new Date().getHours(), night = hour < 6 || hour >= 17;
    var icon = rainy(cur) ? '☔' : /fog/.test(cur.code) ? '🌫' : cur.temp > 35 ? '🔥' : /cloudy/.test(cur.code) ? '⛅' : night ? '🌙' : '☀';
    var text = icon + ' ' + Math.round(cur.temp) + '° ' + c[1];
    if (!rainy(cur)) {
      var next = series.filter(function (s) { var t = new Date(s.t).getTime(); return t > now && t < now + 6 * 3600e3 && rainy(s); })[0];
      if (next) text += ' · مطر الساعة ' + hourText(new Date(next.t).getHours());
    }
    return text;
  }

  /* ---------- الزبون ده؟ ---------- */
  var askTimer = null, askStarted = 0, askInv = null;
  function afterPay(inv) {
    try {
      if (!(ready && C.enabled && C.customer !== 'off') || !inv || inv.id == null) return;
      closeAsk();
      askInv = inv;
      var box = $('sm-ask');
      box.textContent = '';
      box.appendChild(el('div', { cls: 'sm-ask-h' }, [el('b', { text: 'الزبون ده؟' }), el('span', { text: 'دوسة واحدة · مش لازم' })]));
      box.appendChild(el('div', { cls: 'sm-ask-k' }, KINDS.map(function (k) {
        return el('button', { type: 'button', style: 'background:' + k[3], onclick: function () { pick(k[0]); } },
          [el('i', { text: k[2] }), el('span', { text: k[1] })]);
      })));
      box.appendChild(el('div', { cls: 'sm-ask-bar' }, [el('i', { id: 'sm-ask-line' })]));
      show(box, true);
      askStarted = Date.now();
      askTimer = setInterval(function () {
        var left = 1 - (Date.now() - askStarted) / AUTO_CLOSE;
        var line = $('sm-ask-line'); if (line) line.style.width = Math.max(0, left * 100) + '%';
        if (left <= 0) pick(0);
      }, 100);
    } catch (e) { closeAsk(); }
  }
  function pick(kind) {
    var inv = askInv;
    closeAsk();
    if (inv) data.saveCustomer(inv.id, kind).catch(function () { /* مش مهم: الفاتورة سليمة */ });
  }
  function closeAsk() {
    clearInterval(askTimer); askTimer = null; askInv = null;
    var box = $('sm-ask'); if (box) { show(box, false); box.textContent = ''; }
  }

  /* ---------- كل صنف بالساعة ---------- */
  var H = { period: 28, day: -1, item: null, rows: null, loadedFor: 0 };
  function businessDay(d) { var x = new Date(d.getTime() - DAY_START * 3600e3); return new Date(x.getFullYear(), x.getMonth(), x.getDate()); }
  function render() {
    var v = $('v-hours'); if (!v) return;
    var since = new Date(businessDay(new Date()).getTime() - H.period * 864e5 + DAY_START * 3600e3);
    if (!H.rows || H.loadedFor !== H.period) {
      $('sm-h-table').textContent = 'بيحمّل…';
      data.sales(since).then(function (rows) { H.rows = rows; H.loadedFor = H.period; draw(); },
        function () { $('sm-h-table').textContent = 'مفيش نت دلوقتي. جرّب تاني.'; });
      return;
    }
    draw();
  }
  function draw() {
    // النهارده لسه مخلصش: بيبوّظ المتوسط، فبنحسب الأيام اللي خلصت بس
    var today = businessDay(new Date()).getTime();
    var rows = H.rows.filter(function (r) { var bd = businessDay(r.at); return bd.getTime() < today && (H.day < 0 || bd.getDay() === H.day); });
    var days = {}, items = {}, hours = {}, who = {}, whoAll = {}, whoN = 0;
    rows.forEach(function (r) {
      var bd = businessDay(r.at).getTime(); days[bd] = 1;
      var h = r.at.getHours();
      (r.lines || []).forEach(function (l) {
        var it = items[l.n] || (items[l.n] = { name: l.n, total: 0, byHour: {} });
        it.total += Number(l.q) || 0; it.byHour[h] = (it.byHour[h] || 0) + (Number(l.q) || 0);
        hours[h] = (hours[h] || 0) + (Number(l.q) || 0);
        if (r.kind > 0) { (who[l.n] = who[l.n] || {})[r.kind] = (who[l.n][r.kind] || 0) + 1; }
      });
      if (r.kind > 0) { whoAll[r.kind] = (whoAll[r.kind] || 0) + 1; whoN++; }
    });
    var nDays = Object.keys(days).length;
    var list = Object.keys(items).map(function (k) { return items[k]; }).sort(function (a, b) { return b.total - a.total; });
    var all = list.reduce(function (s, x) { return s + x.total; }, 0);
    // الساعات اللي فيها بيع حقيقي (مش بيعة بالصدفة الساعة 3 الفجر)
    var cols = [];
    for (var i = 0; i < 24; i++) { var h = (DAY_START + i) % 24; if ((hours[h] || 0) >= all * 0.02 && hours[h] > 0) cols.push(h); }
    $('sm-h-sub').textContent = nDays ? '(متوسط اليوم · ' + nDays + ' ' + (nDays === 1 ? 'يوم' : nDays <= 10 ? 'أيام' : 'يوم') + ' شغل)' : '';
    var box = $('sm-h-table'); box.textContent = '';
    if (nDays < 3 || !list.length) {
      box.appendChild(el('div', { cls: 'empty', text: 'لسه البيانات مش كفاية. بعد أسبوع بيع هتلاقي هنا كل صنف بيتباع كام في كل ساعة.' }));
      $('sm-h-notes').textContent = ''; drawWho(whoAll, whoN, 'كل الأصناف'); return;
    }
    var max = 0;
    list.forEach(function (it) { cols.forEach(function (h) { max = Math.max(max, (it.byHour[h] || 0) / nDays); }); });
    var t = el('table', { cls: 'sm-heat' });
    t.appendChild(el('thead', null, [el('tr', null, [el('th', { text: 'الصنف' })].concat(cols.map(function (h) { return el('th', { text: hourText(h) }); })).concat([el('th', { text: 'في اليوم' })]))]));
    var tb = el('tbody');
    list.forEach(function (it) {
      var tr = el('tr', { cls: H.item === it.name ? 'on' : '', onclick: function () { H.item = H.item === it.name ? null : it.name; draw(); } },
        [el('th', { text: it.name })]);
      cols.forEach(function (h) {
        var v = (it.byHour[h] || 0) / nDays, a = max ? v / max : 0;
        tr.appendChild(el('td', { text: v ? String(num(v)) : '', style: v ? 'background:rgba(234,88,12,' + (0.15 + a * 0.85).toFixed(2) + ');color:' + (a > 0.45 ? '#fff' : '#111') : '' }));
      });
      tr.appendChild(el('td', { cls: 'tot', text: String(num(it.total / nDays)) }));
      tb.appendChild(tr);
    });
    t.appendChild(tb); box.appendChild(t);
    var notes = $('sm-h-notes'); notes.textContent = '';
    list.slice(0, 3).forEach(function (it) {
      var best = cols.slice().sort(function (a, b) { return (it.byHour[b] || 0) - (it.byHour[a] || 0); })[0];
      if (best != null && it.byHour[best]) notes.appendChild(el('li', { text: it.name + ': أكتر وقت بيتباع فيه ' + hourText(best) + ' لـ ' + hourText(best + 1) + '.' }));
    });
    var it = H.item && who[H.item];
    if (H.item) { var n = 0; Object.keys(it || {}).forEach(function (k) { n += it[k]; }); drawWho(it || {}, n, H.item); }
    else drawWho(whoAll, whoN, 'كل الأصناف');
  }
  function drawWho(map, n, title) {
    var box = $('sm-who'); box.textContent = '';
    box.appendChild(el('div', { cls: 'sm-who-h', text: 'مين بيشتري ' + title + '؟' }));
    if (!n) { box.appendChild(el('p', { cls: 'note', text: 'لسه محدش داس على «الزبون ده؟». شغّله من «بيانات المحل».' })); return; }
    KINDS.slice(0, 5).forEach(function (k) {
      var p = Math.round((map[k[0]] || 0) * 100 / n);
      box.appendChild(el('div', { cls: 'sm-bar' }, [el('span', { text: k[2] + ' ' + KIND_NAME[k[0]] }),
        el('i', null, [el('b', { style: 'width:' + p + '%;background:' + k[3] })]), el('em', { text: p + '%' })]));
    });
    box.appendChild(el('p', { cls: 'note', text: 'من ' + n + ' فاتورة فيها سؤال الزبون' + (H.item ? ' · دوس على الصنف تاني عشان ترجع للكل' : ' · دوس على أي صنف') }));
  }
  function bindHours() {
    var per = $('sm-h-period'), day = $('sm-h-day');
    if (!per || per.dataset.bound) return;
    per.dataset.bound = 1;
    per.addEventListener('change', function () { H.period = Number(per.value); H.item = null; render(); });
    day.addEventListener('change', function () { H.day = Number(day.value); H.item = null; draw(); });
    $('sm-h-reload').addEventListener('click', function () { H.rows = null; render(); });
  }
  function openHours() { bindHours(); H.rows = null; render(); }

  window.__smart = {
    start: function () { try { start(); } catch (e) { /* الذكي مايوقفش الكاشير */ } },
    afterPay: function (inv) { try { afterPay(inv); } catch (e) { } },
    openHours: function () { try { openHours(); } catch (e) { } },
    closeAsk: closeAsk,
    _t: { describe: describe, data: data, H: H, draw: draw, get C() { return C; } }
  };
})();
