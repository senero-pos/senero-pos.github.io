{
  // Percentage and discount calculator: five modes, live results.
  const $ = id => document.getElementById(id), n = id => T.num($(id).value);
  const M = T.money, P = T.pct;
  let mode = 'after';

  const calc = {
    after() {
      const p = n('a_price'), d = n('a_pct'), fin = p * (100 - d) / 100;
      return { t: 'السعر بعد الخصم', big: M(fin),
        lines: [['السعر الأصلي', M(p)], ['قيمة الخصم', M(p - fin)], ['الزبون يدفع', M(fin), 1]],
        note: `خصم ${P(d)} على ${M(p)} = الزبون بيوفّر ${M(p - fin)} جنيه.` };
    },
    rate() {
      const o = n('r_old'), w = n('r_new'), r = (o - w) / o * 100;
      return { t: 'نسبة الخصم', big: P(r),
        lines: [['السعر الأصلي', M(o)], ['السعر الجديد', M(w)], ['الفرق', M(o - w), 1]],
        note: r < 0 ? 'السعر الجديد أعلى من القديم، يعني دي زيادة مش خصم.' : `من ${M(o)} لـ ${M(w)} = خصم ${P(r)}.` };
    },
    of() {
      const p = n('o_pct'), x = n('o_num'), v = x * p / 100;
      return { t: `${P(p)} من ${M(x)}`, big: M(v),
        lines: [['الرقم', M(x)], ['النسبة', P(p)], ['الناتج', M(v), 1], ['الرقم بعد ما تزوّده', M(x + v)], ['الرقم بعد ما تنقّصه', M(x - v)]],
        note: `${P(p)} من ${M(x)} = ${M(v)}.` };
    },
    up() {
      const p = n('u_price'), u = n('u_pct'), raw = p * (100 + u) / 100;
      const fin = $('u_round').checked ? Math.round(raw / 5) * 5 : raw;
      return { t: 'السعر الجديد', big: M(fin),
        lines: [['السعر الحالي', M(p)], ['السعر بالظبط', M(raw)], ['السعر الجديد', M(fin), 1], ['الزيادة الفعلية', P((fin - p) / p * 100)]],
        note: 'لو عندك منيو كبير، SENERO بيغيّر كل الأسعار مرة واحدة من ملف إكسل.' };
    },
    chg() {
      const a = n('c_from'), b = n('c_to'), r = (b - a) / a * 100;
      return { t: r >= 0 ? 'نسبة الزيادة' : 'نسبة النقص', big: P(Math.abs(r)),
        lines: [['القديم', M(a)], ['الجديد', M(b)], ['الفرق', M(b - a), 1]],
        note: r >= 0 ? `زيادة ${P(r)} عن القديم.` : `نقص ${P(-r)} عن القديم.` };
    }
  };

  function show() {
    const r = calc[mode]();
    $('o_title').textContent = r.t;
    $('o_big').textContent = r.big;
    $('o_lines').innerHTML = r.lines.map(([k, v, t]) =>
      `<div${t ? ' class="tot"' : ''}><span>${k}</span><span>${v}</span></div>`).join('');
    $('o_note').textContent = r.note;
  }

  $('modes').addEventListener('click', e => {
    const b = e.target.closest('button[data-m]'); if (!b) return;
    mode = b.dataset.m;
    document.querySelectorAll('#modes button').forEach(x => x.setAttribute('aria-pressed', x === b));
    document.querySelectorAll('[data-f]').forEach(f => f.hidden = f.dataset.f !== mode);
    show();
  });
  $('chips').addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    $('a_pct').value = b.textContent; $('a_pct').dispatchEvent(new Event('input', { bubbles: true }));
  });
  document.addEventListener('input', show);
  document.addEventListener('change', show);
  $('cp').addEventListener('click', e => T.copy($('o_title').textContent + ': ' + $('o_big').textContent, e.currentTarget));

  T.remember('percent', ['a_price', 'a_pct', 'r_old', 'r_new', 'o_pct', 'o_num', 'u_price', 'u_pct', 'u_round', 'c_from', 'c_to']);
  show();
}
