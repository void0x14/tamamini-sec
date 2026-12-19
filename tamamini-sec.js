(async () => {
  const frame = () => new Promise(r => requestAnimationFrame(r));
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const q = () => document.querySelectorAll('[role=checkbox]');
  const findSc = () => {
    const a = document.querySelector('[role=checkbox]');
    for (let n = a; n && n !== document.documentElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (/(auto|scroll|overlay)/.test(s.overflowY) && n.scrollHeight > n.clientHeight + 20) return n;
    }
    return null;
  };
  const counter = () => +((document.querySelector('div.IT4Wo')?.textContent || '').match(/\d+/) || [0])[0];
  const isGroup = el => el.classList.contains('R4HkWb');
  const sc = findSc();
  if (!sc) return { err: 'checkbox yok' };
  const srT = () => sc.getBoundingClientRect().top;
  const bounds = () => {
    const nb = q(); if (!nb.length) return null;
    const sr = srT(); let mx = -Infinity, mn = Infinity;
    for (const e of nb) { const r = e.getBoundingClientRect().top - sr; if (r > mx) mx = r; if (r < mn) mn = r; }
    return { mx, mn };
  };
  const overlap = b => b && b.mn <= sc.clientHeight && b.mx >= 0;
  const atBottom = () => sc.scrollTop >= sc.scrollHeight - sc.clientHeight - 2;

  const startCounter = counter();
  const verifyMode = startCounter > 0;     // sayfada zaten secim varsa tiklama basina sayac dogrulamasi
  const done = new Set();
  const orig = sc.scrollTop, t0 = performance.now();
  let iters = 0, clicks = 0, restored = 0, negDelta = 0, reason = null;

  sc.scrollTop = 0;
  for (let f = 0; f < 300; f++) { await frame(); if (overlap(bounds())) break; }

  for (; iters < 4000; iters++) {
    const bs = q();
    if (!bs.length) { await frame(); continue; }

    const c0 = counter();
    let n = 0;
    for (const el of bs) {
      if (!isGroup(el)) continue;
      const lbl = el.getAttribute('aria-label');
      if (!lbl || done.has(lbl)) continue;
      if (el.getAttribute('aria-checked') === 'true') { done.add(lbl); continue; }
      done.add(lbl);
      if (verifyMode) {
        const cb = counter();
        el.click();
        let d = 0;
        for (let i = 0; i < 25; i++) { await sleep(20); d = counter() - cb; if (d !== 0) break; }
        if (d < 0) { el.click(); restored++; await sleep(30); } else { clicks++; n++; }
      } else {
        el.click(); clicks++; n++;
      }
    }

    const b = bounds();
    if (!b) break;
    const jump = b.mx + 300;
    if (jump <= 0) { reason = 'jump<=0'; break; }
    const before = sc.scrollTop;
    sc.scrollTop = before + jump;
    if (Math.abs(sc.scrollTop - before) < 1) { reason = 'dip'; break; }

    let dir = 1;
    for (let f = 0; f < 80; f++) {
      await frame();
      if (overlap(bounds())) break;
      if (atBottom()) break;
      if (f >= 2) { sc.scrollTop = sc.scrollTop + dir; dir = -dir; }   // her karede scroll olayi tetikle
    }
    if (n && counter() - c0 < 0) negDelta++;
  }

  const ms = Math.round(performance.now() - t0);
  sc.scrollTop = orig; await frame();
  return { verifyMode, startCounter, iters, clicks, restored, negDelta, ms, reason,
           counter: counter(), groups: done.size, msPerIter: +(ms / iters).toFixed(1) };
})()
