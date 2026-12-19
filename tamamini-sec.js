(async () => {
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const q = () => document.querySelectorAll('[role=checkbox]');
  const counter = () => +((document.querySelector('div.IT4Wo')?.textContent || '').match(/\d+/) || [0])[0];
  const findSc = () => {
    const a = document.querySelector('[role=checkbox]');
    for (let n = a; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll|overlay)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 20) return n;
    }
    return null;
  };
  let sc = findSc();
  for (let i = 0; !sc && i < 90; i++) { await frame(); sc = findSc(); }
  if (!sc) return { err: 'no-scroller' };

  // kalici kimlik: tile jslog icindeki 8:AF1Qip... kimligi; yoksa gun basligi + konum
  const keyOf = el => {
    if (el.classList.contains('R4HkWb')) {
      const d = el.closest('.I9QCXd');
      const h = d ? (d.querySelector('.xA0gfb')?.textContent || '') : '';
      const st = d ? (d.getAttribute('style') || '').replace(/\s+/g, '') : '';
      return 'G|' + h + '|' + st;
    }
    const tile = el.closest('.rtIMgb');
    const jl = tile ? (tile.getAttribute('jslog') || '') : '';
    const m = jl.match(/8:([A-Za-z0-9_-]+)/);
    if (m) return 'P|' + m[1];
    const d = el.closest('.I9QCXd');
    const st = d ? (d.getAttribute('style') || '').replace(/\s+/g, '') : '';
    return 'P|' + st + '|' + (el.getAttribute('aria-label') || '');
  };

  const srT = () => sc.getBoundingClientRect().top;
  const bounds = () => {
    const nb = q(); if (!nb.length) return null;
    const sr = srT(); let mx = -Infinity, mn = Infinity;
    for (const e of nb) { const r = e.getBoundingClientRect().top - sr; if (r > mx) mx = r; if (r < mn) mn = r; }
    return { mx, mn };
  };
  const overlap = b => b && b.mn <= sc.clientHeight && b.mx >= 0;
  const atBottom = () => sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 2;
  const sig = () => { const bs = q(); if (!bs.length) return '0'; return bs.length + ':' + keyOf(bs[0]) + ':' + keyOf(bs[bs.length - 1]); };
  const dayHasGroup = el => { const d = el.closest('.I9QCXd'); return !!(d && d.querySelector('.R4HkWb')); };

  const orig = sc.scrollTop, t0 = performance.now();
  const done = new Set();
  let iters = 0, clicks = 0, groups = 0, photos = 0, negDelta = 0, stuck = 0;

  sc.scrollTop = 0;
  for (let f = 0; f < 300; f++) { await frame(); if (overlap(bounds())) break; }

  for (; iters < 4000; iters++) {
    const bs = q(); if (!bs.length) { await frame(); continue; }
    const c0 = counter();
    for (const el of bs) {
      const isG = el.classList.contains('R4HkWb');
      if (!isG && dayHasGroup(el)) continue;
      const k = keyOf(el);
      if (done.has(k)) continue;
      if (el.getAttribute('aria-checked') === 'true') { done.add(k); continue; }
      done.add(k);
      el.click(); clicks++; if (isG) groups++; else photos++;
    }
    const b = bounds(); if (!b) break;
    const jump = b.mx + 300; if (jump <= 0) break;
    const before = sc.scrollTop;
    const prevSig = sig();
    sc.scrollTop = before + jump;
    if (Math.abs(sc.scrollTop - before) < 1) break;
    let dir = 1, changed = false;
    for (let f = 0; f < 120; f++) {
      await frame();
      if (sig() !== prevSig) { changed = true; if (overlap(bounds())) break; }
      if (atBottom()) break;
      if (f >= 2) { sc.scrollTop = sc.scrollTop + dir; dir = -dir; }
    }
    if (!changed) stuck++;
    if (clicks && counter() < c0) negDelta++;
  }
  const ms = Math.round(performance.now() - t0);
  sc.scrollTop = orig; await frame();
  return { iters, clicks, groups, photos, negDelta, stuck, ms, counter: counter(), seen: done.size };
})()
