{
  // QR maker: builds the payload for the chosen kind and draws it on a canvas with a caption.
  qrcode.stringToBytes = qrcode.stringToBytesFuncs['UTF-8'];
  const $ = id => document.getElementById(id);
  let kind = 'url';

  const egPhone = s => {
    let d = String(s).replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, '');
    if (d.startsWith('00')) d = d.slice(2);
    if (d.startsWith('0')) d = '20' + d.slice(1);
    return d;
  };
  const wifiEsc = s => s.replace(/([\\;,:"])/g, '\\$1');

  function payload() {
    switch (kind) {
      case 'url': {
        let u = $('url').value.trim();
        if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u;
        return [u, u];
      }
      case 'wifi': {
        const ss = $('ssid').value.trim(), pw = $('wifipw').value, enc = $('enc').value;
        if (!ss) return ['', ''];
        return [`WIFI:T:${enc};S:${wifiEsc(ss)};${enc === 'nopass' ? '' : 'P:' + wifiEsc(pw) + ';'};`, 'واي فاي: ' + ss];
      }
      case 'wa': {
        const p = egPhone($('waphone').value), m = $('wamsg').value.trim();
        if (!p) return ['', ''];
        return ['https://wa.me/' + p + (m ? '?text=' + encodeURIComponent(m) : ''), 'واتساب: +' + p];
      }
      case 'tel': {
        const p = egPhone($('tel').value);
        return p ? ['tel:+' + p, 'تليفون: +' + p] : ['', ''];
      }
      case 'geo': {
        const g = $('geo').value.trim();
        const m = g.match(/^\s*(-?\d+(?:\.\d+)?)\s*[,،]\s*(-?\d+(?:\.\d+)?)\s*$/);
        if (m) return ['https://maps.google.com/?q=' + m[1] + ',' + m[2], 'لوكيشن: ' + m[1] + ', ' + m[2]];
        return [g, g];
      }
      default: {
        const t = $('text').value;
        return [t, t];
      }
    }
  }

  function draw() {
    const [data, shown] = payload();
    const cv = $('qr'), ctx = cv.getContext('2d');
    const fg = $('fg').value, bg = $('bg').value, cap = $('cap').value.trim();
    const W = 600, pad = 40, capH = cap ? 80 : 0;
    cv.width = W; cv.height = W + capH;
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, W + capH);
    if (!data) {
      ctx.fillStyle = '#94a3b8'; ctx.font = '600 30px Cairo, sans-serif'; ctx.textAlign = 'center';
      ctx.fillText('اكتب البيانات الأول', W / 2, W / 2);
      $('what').textContent = ''; $('dl').removeAttribute('href'); return;
    }
    let q;
    try { q = qrcode(0, 'M'); q.addData(data); q.make(); }
    catch (e) { ctx.fillStyle = '#ef4444'; ctx.font = '600 28px Cairo, sans-serif'; ctx.textAlign = 'center'; ctx.fillText('الكلام طويل أوي على كود واحد', W / 2, W / 2); return; }
    const n = q.getModuleCount(), cell = (W - pad * 2) / n;
    ctx.fillStyle = fg;
    for (let r = 0; r < n; r++) for (let c = 0; c < n; c++)
      if (q.isDark(r, c)) ctx.fillRect(Math.floor(pad + c * cell), Math.floor(pad + r * cell), Math.ceil(cell), Math.ceil(cell));
    if (cap) {
      ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.direction = 'rtl';
      ctx.font = '800 40px Cairo, sans-serif';
      ctx.fillText(cap, W / 2, W + 34, W - 40);
    }
    $('what').textContent = 'الكود فيه: ' + shown;
    $('dl').href = cv.toDataURL('image/png');
    $('cp').dataset.v = data;
  }

  $('kinds').addEventListener('click', e => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    kind = b.dataset.k;
    document.querySelectorAll('#kinds button').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('[data-f]').forEach(f => f.hidden = f.dataset.f !== kind);
    draw();
  });
  document.addEventListener('input', draw);
  $('pr').addEventListener('click', () => {
    const w = window.open('', '_blank');
    if (!w) { try { window.print(); } catch (e) {} return; }
    w.document.write('<img src="' + $('qr').toDataURL() + '" style="width:6cm" onload="print()">');
    w.document.close();
  });
  $('cp').addEventListener('click', e => T.copy(e.currentTarget.dataset.v || '', e.currentTarget));

  T.remember('qr', ['url', 'ssid', 'enc', 'waphone', 'wamsg', 'tel', 'geo', 'text', 'fg', 'bg', 'cap']);
  document.fonts?.ready.then(draw);
  draw();
}
