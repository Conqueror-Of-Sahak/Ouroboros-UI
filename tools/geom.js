() => {
  const screen = document.getElementById('screen');
  const sr = screen.getBoundingClientRect();
  const k = 1280 / sr.width;
  const out = [];
  const pathOf = (el) => {
    const parts = [];
    let n = el;
    while (n && n !== screen) {
      const p = n.parentElement;
      const idx = p ? Array.prototype.indexOf.call(p.children, n) : 0;
      parts.unshift(n.tagName.toLowerCase() + (n.id ? '#' + n.id : '') + '[' + idx + ']');
      n = p;
    }
    return parts.join('>');
  };
  const walk = (el) => {
    const cs = getComputedStyle(el);
    if (cs.display === 'none') return;
    const r = el.getBoundingClientRect();
    const cls = (typeof el.className === 'string' ? el.className : (el.className && el.className.baseVal) || '');
    out.push({
      path: pathOf(el), cls,
      rect: [(r.x - sr.x) * k, (r.y - sr.y) * k, r.width * k, r.height * k].map(v => Math.round(v * 1000) / 1000),
      vis: cs.visibility, op: cs.opacity,
      text: el.childElementCount === 0 ? (el.textContent || '').trim().slice(0, 60) : '',
      fs: cs.fontSize, color: cs.color,
      href: (el.getAttribute && (el.getAttribute('href') || el.getAttribute('src') || '') || '').slice(-80),
      bg: cs.backgroundImage === 'none' ? '' : cs.backgroundImage.slice(-90),
    });
    for (const c of el.children) walk(c);
  };
  walk(screen);
  return {screen: [sr.x, sr.y, sr.width, sr.height], count: out.length, nodes: out};
}
