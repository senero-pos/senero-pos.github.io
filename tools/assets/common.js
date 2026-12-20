// Shared helpers for the SENERO free tools pages.
window.T = {
  // Parse a number typed with Arabic or Latin digits and either comma or dot.
  num(s) {
    s = String(s ?? '').trim()
      .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
      .replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
      .replace(/٫/g, '.').replace(/[,،٬\s]/g, '');
    const n = parseFloat(s);
    return isFinite(n) ? n : NaN;
  },
  // Money with 2 decimals and thousands separators (Latin digits, as on receipts).
  money(n) {
    if (!isFinite(n)) return '—';
    return n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },
  pct(n) {
    if (!isFinite(n)) return '—';
    return (Math.round(n * 100) / 100).toLocaleString('en-US') + '%';
  },
  // Copy text, falling back to a hidden textarea where the clipboard API is refused.
  async copy(text, btn) {
    let ok = false;
    try { await navigator.clipboard.writeText(text); ok = true; } catch (e) {
      const ta = document.createElement('textarea');
      ta.value = text; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch (e2) {}
      ta.remove();
    }
    if (btn) { const old = btn.textContent; btn.textContent = ok ? 'اتنسخ ✓' : 'انسخ يدوي'; setTimeout(() => btn.textContent = old, 1500); }
  },
  // Remember the last inputs of a page in this browser only.
  remember(key, ids) {
    const k = 'senero-tools:' + key;
    try {
      const saved = JSON.parse(localStorage.getItem(k) || '{}');
      ids.forEach(id => { const el = document.getElementById(id); if (el && id in saved) { if (el.type === 'checkbox') el.checked = saved[id]; else el.value = saved[id]; } });
    } catch (e) {}
    const save = () => {
      const o = {};
      ids.forEach(id => { const el = document.getElementById(id); if (el) o[id] = el.type === 'checkbox' ? el.checked : el.value; });
      try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {}
    };
    document.addEventListener('input', save);
    document.addEventListener('change', save);
  }
};
