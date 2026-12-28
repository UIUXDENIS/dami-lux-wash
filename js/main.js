/* Dami Lux Wash: fără biblioteci externe */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

  /* ---------- Semnal slab: o imagine care nu s-a încărcat se mai cere de două ori ---------- */
  const reia = (im) => {
    const n = Number(im.dataset.reia || 0);
    if (n > 1) return;
    im.dataset.reia = n + 1;
    setTimeout(() => { im.loading = 'eager'; im.src = im.getAttribute('src'); }, 900 * (n + 1));
  };
  document.addEventListener('error', (e) => { if (e.target instanceof HTMLImageElement) reia(e.target); }, true);
  $$('img').forEach((im) => { if (im.complete && im.currentSrc && !im.naturalWidth) reia(im); });

  /* ---------- Prețuri ---------- */
  const PRETURI = {
    complex:  { autoturism: 190, monovolum: 210, suv: 230, microbuz: 250 },
    exterior: { autoturism: 100, monovolum: 110, suv: 120, microbuz: 130 },
    interior: { autoturism: 90,  monovolum: 100, suv: 110, microbuz: 120 },
    motor:    { autoturism: 100, monovolum: 100, suv: 120, microbuz: 100 }
  };
  const MASINI = { autoturism: 'Autoturism', monovolum: 'Monovolum', suv: 'SUV', microbuz: 'Microbuz' };
  const SERVICII = { complex: 'Spălare complexă', exterior: 'Spălare exterior', interior: 'Curățare interior', motor: 'Spălare motor' };

  /* Fiecare coloană se rotește la cifra ei. Lățimile vin din font, ca 1 să nu lase goluri.
     Prețul mare își așază cifrele față de centru, ca să rămână mereu în mijlocul mașinii. */
  function cifre(el, { centrat = false } = {}) {
    const text = document.createElement('span');
    text.className = 'sr';
    const cif = document.createElement('span');
    cif.className = 'cif';
    cif.setAttribute('aria-hidden', 'true');
    const coloane = [0, 1, 2].map((i) => {
      const c = document.createElement('span'), s = document.createElement('span');
      c.className = 'cif__c'; s.className = 'cif__s';
      s.style.transitionDelay = `${i * 35}ms`;
      for (const n of ['\u00a0', 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]) {
        const x = document.createElement('span'); x.textContent = n; s.append(x);
      }
      c.append(s); cif.append(c);
      return { c, s };
    });
    let lat = [], v;
    const pune = (nou = v) => {
      v = nou;
      const pozitii = String(v).padStart(3, ' ').split('').map((d) => (d === ' ' ? 0 : Number(d) + 1));
      const tot = pozitii.reduce((t, n) => t + lat[n], 0);
      let x = -tot / 2;
      text.textContent = v;
      coloane.forEach(({ c, s }, i) => {
        const n = pozitii[i];
        s.style.transform = `translateY(${(-100 * n) / 11}%)`;
        if (centrat) c.style.transform = `translateX(${x.toFixed(3)}em)`;
        else c.style.width = `${lat[n].toFixed(3)}em`;
        x += lat[n];
      });
      if (centrat) el.parentElement.style.setProperty('--capat', (tot / 2).toFixed(3));
    };
    const masoara = () => {
      const em = parseFloat(getComputedStyle(cif).fontSize);
      lat = [...coloane[0].s.children].map((x, n) => (n ? x.getBoundingClientRect().width / em - (centrat ? .02 : 0) : 0));
    };
    v = Number(el.textContent);
    el.textContent = '';
    el.append(text, cif);
    masoara(); pune();
    document.fonts.ready.then(() => { masoara(); pune(); });
    return pune;
  }

  const calc = $('[data-calc]');
  if (calc) {
    const randuri = Object.fromEntries($$('[data-pret]', calc).map((b) => [b.dataset.pret, cifre(b)]));
    const total = cifre($('[data-total]', calc), { centrat: true }), scena = $('[data-scena]', calc);
    const ordM = Object.keys(MASINI), ordS = Object.keys(SERVICII);
    const ce = $('[data-total-text]', calc), sr = $('[data-total-sr]', calc);
    const arata = (anunta) => {
      const m = calc.elements.masina.value, s = calc.elements.serviciu.value;
      for (const k in randuri) randuri[k](PRETURI[k][m]);
      total(PRETURI[s][m]);
      calc.style.setProperty('--m', ordM.indexOf(m));
      calc.style.setProperty('--s', ordS.indexOf(s));
      ce.textContent = `${MASINI[m]} · ${SERVICII[s]}`;
      if (anunta) sr.textContent = `${MASINI[m]}, ${SERVICII[s].toLowerCase()}: ${PRETURI[s][m]} lei`;
    };
    calc.addEventListener('change', () => arata(true));
    calc.addEventListener('submit', (e) => e.preventDefault());
    $$('[data-alege]').forEach((a) => a.addEventListener('click', () => {
      calc.elements.serviciu.value = a.dataset.alege;
      arata(true);
    }));
    arata(false);

    /* Mașina se poate trage cu degetul spre următoarea. */
    let deget = null, sx = 0, sy = 0, t0 = 0, mers = false;
    const lasa = (e) => {
      if (e.pointerId !== deget) return;
      const dx = e.clientX - sx, viteza = Math.abs(dx) / (performance.now() - t0);
      const pas = mers && e.type === 'pointerup' && (Math.abs(dx) > scena.clientWidth * .22 || viteza > .35) ? -Math.sign(dx) : 0;
      deget = null; mers = false;
      scena.classList.remove('is-drag');
      scena.style.removeProperty('--trage');
      const i = ordM.indexOf(calc.elements.masina.value) + pas;
      if (pas && ordM[i]) { calc.elements.masina.value = ordM[i]; arata(true); }
    };
    scena.addEventListener('pointerdown', (e) => {
      if (deget !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      deget = e.pointerId; sx = e.clientX; sy = e.clientY; t0 = performance.now(); mers = false;
    });
    scena.addEventListener('pointermove', (e) => {
      if (e.pointerId !== deget) return;
      const dx = e.clientX - sx;
      if (!mers) {
        if (Math.abs(dx) < 6 || Math.abs(dx) < Math.abs(e.clientY - sy)) return;
        mers = true; scena.setPointerCapture(deget); scena.classList.add('is-drag');
      }
      const i = ordM.indexOf(calc.elements.masina.value), capat = (i === 0 && dx > 0) || (i === ordM.length - 1 && dx < 0);
      scena.style.setProperty('--trage', `${capat ? dx * .25 : dx}px`);
    });
    scena.addEventListener('pointerup', lasa);
    scena.addEventListener('pointercancel', lasa);

    /* Toate mașinile se încarcă înainte să ajungi la ele, nu la prima alegere. */
    new IntersectionObserver(([e], io) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      $$('img', scena).forEach((im) => { im.loading = 'eager'; });
    }, { rootMargin: '80% 0px' }).observe(scena);
  }

  /* ---------- Înainte și după ---------- */
  const cmp = $('[data-cmp]');
  if (cmp) {
    const strat = $('[data-cmp-before]', cmp), linie = $('[data-cmp-line]', cmp), range = $('[data-cmp-range]', cmp);
    const tl = $('[data-cmp-l]', cmp), tr = $('[data-cmp-r]', cmp);
    let activ = null, x0 = 0, y0 = 0, trage = false, atins = false;
    const pune = (p, lin) => {
      p = clamp(p, 0, 100);
      cmp.classList.toggle('is-glide', !!lin);
      strat.style.clipPath = `inset(0 ${100 - p}% 0 0)`;
      linie.style.transform = `translateX(${p}%)`;
      range.value = p;
      range.setAttribute('aria-valuetext', `${Math.round(p)}% din imagine arată mașina înainte de spălare`);
      tl.classList.toggle('is-off', p < 16);
      tr.classList.toggle('is-off', p > 84);
    };
    const din = (e) => { const r = cmp.getBoundingClientRect(); return ((e.clientX - r.left) / r.width) * 100; };
    cmp.addEventListener('pointerdown', (e) => {
      if (activ !== null || (e.pointerType === 'mouse' && e.button !== 0)) return;
      activ = e.pointerId; x0 = e.clientX; y0 = e.clientY; atins = true;
      trage = e.pointerType === 'mouse';
      cmp.setPointerCapture(activ);
      if (trage) { cmp.classList.add('is-drag'); pune(din(e), true); }
    });
    cmp.addEventListener('pointermove', (e) => {
      if (e.pointerId !== activ) return;
      if (!trage) {
        if (Math.abs(e.clientX - x0) < 4 || Math.abs(e.clientX - x0) < Math.abs(e.clientY - y0)) return;
        trage = true; cmp.classList.add('is-drag');
      }
      pune(din(e), false);
    });
    const gata = (e) => {
      if (e.pointerId !== activ) return;
      if (e.type === 'pointerup' && !trage) pune(din(e), true);
      activ = null; trage = false; cmp.classList.remove('is-drag');
    };
    cmp.addEventListener('pointerup', gata);
    cmp.addEventListener('pointercancel', gata);
    range.addEventListener('input', () => { atins = true; pune(Number(range.value), false); });

    /* O singură dată: linia vine de la „înainte” spre mijloc, ca să se vadă că se mișcă. */
    if (!calm.matches && 'IntersectionObserver' in window) {
      pune(82, false);
      const io = new IntersectionObserver(([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        if (atins) return;
        const t0 = performance.now(), dur = 1100;
        const pas = (t) => {
          if (atins) return;
          const k = clamp((t - t0) / dur, 0, 1), q = k < .5 ? 8 * k ** 4 : 1 - (-2 * k + 2) ** 4 / 2;
          pune(82 - 32 * q, false);
          if (k < 1) requestAnimationFrame(pas);
        };
        requestAnimationFrame(pas);
      }, { threshold: .45 });
      io.observe(cmp);
    } else pune(50, false);
  }

  /* ---------- Fiecare detaliu contează ---------- */
  const det = $('[data-det]');
  if (det) {
    const cadre = $$('.fr', det), poze = cadre.map((f) => $('picture', f)), bare = $$('.det__bar i', det);
    const cap = document.createElement('div');
    cap.className = 'det__cap';
    cap.setAttribute('aria-hidden', 'true');
    const texte = cadre.map((f) => { const s = document.createElement('span'); s.textContent = $('p', f).textContent; cap.append(s); return s; });
    $('.det__pin', det).append(cap);
    cadre.forEach((f) => { const s = document.createElement('span'); s.className = 'sr'; s.textContent = $('p', f).textContent; f.append(s); });
    const N = cadre.length - 1;
    let aproape = false, cerut = false, curent = -1;
    const deseneaza = () => {
      cerut = false;
      const r = det.getBoundingClientRect(), cursa = r.height - innerHeight;
      const p = clamp(-r.top / cursa, 0, 1) * N;
      let on = 0;
      cadre.forEach((f, i) => {
        const intra = i === 0 ? 1 : clamp((p - (i - 1) - .35) / .6, 0, 1);
        const iese = i === N ? 0 : clamp((p - i - .35) / .6, 0, 1);
        if (intra > .5) on = i;
        const vis = intra > 0 && iese < 1;
        f.classList.toggle('is-vis', vis);
        if (vis && !calm.matches) {
          f.style.transform = `translateY(${(1 - intra) * 100}%)`;
          poze[i].style.transform = `translateY(${(1 - intra) * -72 - iese * 9}%)`;
        }
        bare[i].style.setProperty('--p', i < on ? 1 : i === on ? clamp(i === 0 ? p / .65 : (p - i + .35) / (i === N ? .35 : 1), .06, 1) : 0);
      });
      if (on !== curent) {
        curent = on;
        texte.forEach((t, i) => t.classList.toggle('is-on', i === on));
        cadre.forEach((f, i) => f.classList.toggle('is-on', i === on));
      }
    };
    const cere = () => { if (aproape && !cerut) { cerut = true; requestAnimationFrame(deseneaza); } };
    new IntersectionObserver(([e]) => {
      aproape = e.isIntersecting;
      if (aproape) { $$('img', det).forEach((im) => { im.loading = 'eager'; }); cere(); }
    }, { rootMargin: '60% 0px' }).observe(det);
    addEventListener('scroll', cere, { passive: true });
    addEventListener('resize', cere, { passive: true });
    deseneaza();
  }

  /* ---------- Bara de sus: dispare la coborâre, revine la urcare ---------- */
  const bara = $('[data-top]'), meniu = $('[data-menu]'), buton = $('[data-menu-btn]');
  const hero = $('.hero');
  const tema = $('meta[name=theme-color]');
  const culoare = () => {
    const plin = scrollY > hero.offsetHeight - bara.offsetHeight || meniu.classList.contains('is-open');
    if (bara.classList.toggle('is-plin', plin) !== (tema.content === '#ffffff')) tema.content = plin ? '#ffffff' : '#0b0c0d';
  };
  let yVechi = scrollY;
  addEventListener('scroll', culoare, { passive: true });
  culoare();
  addEventListener('scroll', () => {
    const y = scrollY, d = y - yVechi;
    if (Math.abs(d) < 6) return;
    bara.classList.toggle('is-up', d > 0 && y > innerHeight * .5 && !meniu.classList.contains('is-open'));
    yVechi = y;
  }, { passive: true });

  /* ---------- Meniul pe telefon ---------- */
  const deschide = (da) => {
    meniu.classList.toggle('is-open', da);
    meniu.inert = !da;
    $$('main, .foot').forEach((el) => { el.inert = da; });
    buton.setAttribute('aria-expanded', da);
    buton.textContent = da ? 'Închide' : 'Meniu';
    culoare();
    document.documentElement.style.overflow = da ? 'hidden' : '';
  };
  buton.addEventListener('click', () => deschide(!meniu.classList.contains('is-open')));
  $$('a', meniu).forEach((a) => a.addEventListener('click', () => deschide(false)));
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && meniu.classList.contains('is-open')) { deschide(false); buton.focus(); }
  });
  matchMedia('(min-width: 981px)').addEventListener('change', (e) => { if (e.matches) deschide(false); });

  /* ---------- Butonul „Sună”: ascuns cât timp alt buton de apel e pe ecran ---------- */
  const suna = $('[data-suna]');
  if (suna && 'IntersectionObserver' in window) {
    const vazute = new Set();
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => (e.isIntersecting ? vazute.add(e.target) : vazute.delete(e.target)));
      suna.classList.toggle('is-off', vazute.size > 0);
    });
    suna.classList.add('is-off');
    $$('.hero__cta, .calc, .loc__t, [data-banda], .foot').forEach((el) => io.observe(el));
  }
})();
