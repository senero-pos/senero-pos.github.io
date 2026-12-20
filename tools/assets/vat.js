{
  // VAT calculator (Egypt 14% by default) with optional restaurant service charge.
  // Order as in SENERO: service on items, then VAT on (items + service).
  const $ = id => document.getElementById(id), n = id => T.num($(id).value);
  const M = T.money, P = T.pct;
  let mode = 'add';

  function show() {
    const amt = n('amt'), q = isFinite(n('qty')) && n('qty') > 0 ? n('qty') : 1;
    const t = n('rate') / 100, svcOn = $('svc_on').checked, s = svcOn ? n('svc') / 100 : 0;
    $('svc_box').hidden = !svcOn;
    $('amt_l').textContent = mode === 'add' ? 'السعر من غير ضريبة' : 'السعر الشامل (اللي الزبون دفعه)';

    let net, svc, tax, total;
    if (mode === 'add') {
      net = amt * q; svc = net * s; tax = (net + svc) * t; total = net + svc + tax;
    } else {
      total = amt * q; net = total / ((1 + s) * (1 + t)); svc = net * s; tax = total - net - svc;
    }
    const lines = [['الأصناف من غير ضريبة', M(net)]];
    if (svcOn) lines.push([`الخدمة ${P(s * 100)}`, M(svc)]);
    lines.push([`الضريبة ${P(t * 100)}`, M(tax)], ['الإجمالي', M(total), 1]);

    $('o_title').textContent = mode === 'add' ? 'الإجمالي شامل الضريبة' : 'الضريبة اللي جوه السعر';
    $('o_big').textContent = mode === 'add' ? M(total) : M(tax);
    $('o_lines').innerHTML = lines.map(([k, v, x]) =>
      `<div${x ? ' class="tot"' : ''}><span>${k}</span><span>${v}</span></div>`).join('');
    $('o_note').textContent = mode === 'add'
      ? `${M(net)} + ${svcOn ? 'خدمة ' + M(svc) + ' + ' : ''}ضريبة ${M(tax)} = ${M(total)} جنيه.`
      : `من ${M(total)} جنيه: ${M(net)} أصناف${svcOn ? ' و' + M(svc) + ' خدمة' : ''} و${M(tax)} ضريبة.`;
    $('cp').dataset.v = lines.map(([k, v]) => k + ': ' + v).join('\n');
  }

  $('modes').addEventListener('click', e => {
    const b = e.target.closest('button[data-m]'); if (!b) return;
    mode = b.dataset.m;
    document.querySelectorAll('#modes button').forEach(x => x.setAttribute('aria-pressed', x === b));
    show();
  });
  document.addEventListener('input', show);
  document.addEventListener('change', show);
  $('cp').addEventListener('click', e => T.copy(e.currentTarget.dataset.v || '', e.currentTarget));

  T.remember('vat', ['amt', 'rate', 'qty', 'svc_on', 'svc']);
  show();
}
