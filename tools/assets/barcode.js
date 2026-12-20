{
  // Barcode + price sticker maker. Lines: name, code, price, copies.
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const latin = s => String(s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d));

  // Sticker layout per size: width/height in mm and barcode bar height in mm.
  const SIZES = {
    '38x25': { w: 38, h: 25, bar: 9 },
    '40x30': { w: 40, h: 30, bar: 11 },
    '50x30': { w: 50, h: 30, bar: 11 },
    '58x40': { w: 58, h: 40, bar: 16 },
    'a4':    { w: 70, h: 37, bar: 14, sheet: true }
  };

  const eanCheck = d12 => {
    let s = 0;
    for (let i = 0; i < 12; i++) s += +d12[i] * (i % 2 ? 3 : 1);
    return (10 - s % 10) % 10;
  };

  // Decide the symbology for a code and fix a missing EAN check digit.
  function normalize(code, i) {
    code = latin(code).trim();
    if (!code) return { code: '99' + String(1001 + i).padStart(6, '0'), fmt: 'CODE128', auto: true };
    if (/^\d{12}$/.test(code)) return { code: code + eanCheck(code), fmt: 'EAN13', fixed: true };
    if (/^\d{13}$/.test(code)) {
      if (+code[12] === eanCheck(code.slice(0, 12))) return { code, fmt: 'EAN13' };
      return { code, fmt: 'CODE128', bad: true };
    }
    if (/^\d{8}$/.test(code)) return { code, fmt: 'EAN8' };
    return { code, fmt: 'CODE128' };
  }

  function parse() {
    return $('items').value.split('\n').map(l => l.trim()).filter(Boolean).map((l, i) => {
      const p = l.split(/\t|[,،]/).map(x => x.trim());
      const price = T.num(p[2]);
      const copies = Math.max(1, Math.min(200, parseInt(latin(p[3] || '1'), 10) || 1));
      return { name: p[0] || '', price, copies, ...normalize(p[1] || '', i) };
    });
  }

  function svgFor(it, sz) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    try {
      JsBarcode(svg, it.code, {
        format: it.fmt, displayValue: $('shownum').checked, fontSize: 14, textMargin: 1,
        height: 60, margin: 0, width: 2, background: 'transparent', font: 'monospace'
      });
    } catch (e) { return ''; }
    svg.setAttribute('preserveAspectRatio', 'none');
    svg.style.width = '100%';
    svg.style.height = (sz.bar + ($('shownum').checked ? 3 : 0)) + 'mm';
    return svg.outerHTML;
  }

  function render() {
    const sz = SIZES[$('size').value], items = parse();
    const shop = $('shop').value.trim(), sn = $('showname').checked, sp = $('showprice').checked;
    let html = '', total = 0;
    const notes = [];
    for (const it of items) {
      const bar = svgFor(it, sz);
      if (!bar) { notes.push(`الكود "${esc(it.code)}" مش نافع للباركود.`); continue; }
      if (it.bad) notes.push(`الكود ${esc(it.code)} رقم التحقق بتاعه غلط، فاتطبع Code 128. راجع الرقم.`);
      if (it.fixed) notes.push(`الكود ${esc(it.code.slice(0, 12))} اتضافله رقم التحقق: ${esc(it.code)}.`);
      const one = `<div class="stk">
        ${shop ? `<div class="shop">${esc(shop)}</div>` : ''}
        ${sn && it.name ? `<div class="nm">${esc(it.name)}</div>` : ''}
        <div class="bc">${bar}</div>
        ${sp && isFinite(it.price) ? `<div class="pr">${T.money(it.price).replace(/\.00$/, '')} <small>ج.م</small></div>` : ''}
      </div>`;
      html += one.repeat(it.copies); total += it.copies;
    }
    const sheet = $('sheet');
    sheet.className = 'sheet' + (sz.sheet ? ' a4' : '');
    sheet.style.setProperty('--w', sz.w + 'mm');
    sheet.style.setProperty('--h', sz.h + 'mm');
    sheet.innerHTML = html || '<p class="hint">اكتب منتج واحد على الأقل.</p>';
    $('count').textContent = total ? `${total} ستيكر` + (sz.sheet ? ` في ${Math.ceil(total / 24)} ورقة A4` : '') : '';
    $('warn').hidden = !notes.length;
    $('warn').innerHTML = notes.join('<br>');
    $('cp').dataset.v = items.map(it => `${it.name}\t${it.code}`).join('\n');
    $('pagecss').textContent = sz.sheet
      ? '@page{size:A4;margin:8mm 0}'
      : `@page{size:${sz.w}mm ${sz.h}mm;margin:0}`;
  }

  const st = document.createElement('style'); st.id = 'pagecss'; document.head.appendChild(st);
  const css = document.createElement('style');
  css.textContent = `
    .sheet{background:#fff;border-radius:12px;padding:12px;display:flex;flex-wrap:wrap;gap:6px;max-height:520px;overflow:auto;color:#000}
    .stk{width:var(--w);height:var(--h);border:1px dashed #94a3b8;padding:1.2mm 1.5mm;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.3mm;overflow:hidden;font-family:Cairo,sans-serif;color:#000;background:#fff}
    .stk .shop{font-size:6pt;font-weight:600;line-height:1;opacity:.8}
    .stk .nm{font-size:7.5pt;font-weight:800;line-height:1.1;text-align:center;max-height:2.3em;overflow:hidden}
    .stk .bc{width:100%;line-height:0}
    .stk .pr{font-size:11pt;font-weight:900;line-height:1;direction:rtl}
    .stk .pr small{font-size:6pt}
    @media print{
      body *{visibility:hidden}
      #sheet,#sheet *{visibility:visible}
      #sheet{position:absolute;inset:0 auto auto 0;padding:0;gap:0;max-height:none;overflow:visible;border-radius:0;display:block}
      #sheet .stk{border:0;break-inside:avoid;page-break-after:always}
      #sheet.a4{display:grid;grid-template-columns:repeat(3,70mm);width:210mm}
      #sheet.a4 .stk{page-break-after:auto}
    }`;
  document.head.appendChild(css);

  document.addEventListener('input', render);
  document.addEventListener('change', render);
  $('pr').addEventListener('click', () => { try { window.print(); } catch (e) {} });
  $('cp').addEventListener('click', e => T.copy(e.currentTarget.dataset.v || '', e.currentTarget));

  T.remember('barcode', ['items', 'size', 'shop', 'showname', 'showprice', 'shownum']);
  document.fonts?.ready.then(render);
  render();
}
