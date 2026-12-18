/* York Barber Shop · site behavior
   Order: 1 build the page from data.js · 2 loading + opening film · 3 opening · 4 scroll
          5 mouse and razor cursor · 6 service detail (#service-id) · 7 booking (saved in this browser).
   Without GSAP (network down) or with reduced motion, everything shows still and works the same. */
(function () {
  'use strict';

  const D = window.YORK, A = window.YORK_AGENDA;
  const doc = document, html = doc.documentElement;
  const $ = (s, c) => (c || doc).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || doc).querySelectorAll(s));
  const G = window.gsap, ST = window.ScrollTrigger;
  const reduz = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fino = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const anima = !!(G && ST) && !reduz;
  const tituloBase = doc.title;
  let lenis = null;
  if (G && ST) { G.registerPlugin(ST); ST.config({ ignoreMobileResize: true }); }

  /* ---------------------------------------------------------
     utilities
     --------------------------------------------------------- */
  const dois = n => String(n).padStart(2, '0');
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const SETA = '<svg class="seta" viewBox="0 0 34 12" aria-hidden="true"><path d="M5 6h25M24.5 1.6 30.5 6l-6 4.4M19.6 3.4 23 6l-3.4 2.6"/><path class="seta-l" d="M3 3.6 5.4 6 3 8.4.6 6Z"/></svg>';

  // photo with its placeholder: the file name shows until the file arrives in assets
  function foto(nome, sizes, alt, lazy) {
    const ws = D.photos[nome], max = ws[ws.length - 1];
    const set = ws.map(w => `assets/fotos/${nome}-${w}.webp ${w}w`).join(', ');
    return `<span class="ph" data-arq="assets/fotos/${nome}-${max}.webp" data-tam="${max} × ${max * 1.25}"><img src="assets/fotos/${nome}-${ws[0]}.webp" srcset="${set}" sizes="${sizes}" alt="${esc(alt)}" width="${max}" height="${max * 1.25}"${lazy ? ' loading="lazy"' : ''} decoding="async"></span>`;
  }
  function ligarPh(raiz) {
    $$('.ph', raiz).forEach(p => {
      if (p.dataset.ligado) return;
      p.dataset.ligado = '1';
      $$('img', p).forEach(img => {
        const ok = () => p.classList.add('ok'), falta = () => { img.style.display = 'none'; p.classList.add('falta'); };
        if (img.complete && img.currentSrc) (img.naturalWidth ? ok : falta)();
        else { img.addEventListener('load', ok, { once: true }); img.addEventListener('error', falta, { once: true }); }
      });
    });
  }

  // splits a text into words (or letters) without losing <em>
  function dividir(el, porLetra) {
    const saida = [], frag = doc.createDocumentFragment();
    (function anda(no, alvo) {
      Array.prototype.slice.call(no.childNodes).forEach(f => {
        if (f.nodeType === 3) {
          f.textContent.split(/(\s+)/).forEach(tok => {
            if (!tok) return;
            if (/^\s+$/.test(tok)) { alvo.appendChild(doc.createTextNode(' ')); return; }
            const p = doc.createElement('span'); p.className = 'pal';
            if (porLetra) {
              Array.from(tok).forEach(c => { const s = doc.createElement('span'); s.className = 'ch'; s.textContent = c; p.appendChild(s); saida.push(s); });
            } else {
              const s = doc.createElement('span'); s.className = 'pi'; s.textContent = tok; p.appendChild(s); saida.push(s);
            }
            alvo.appendChild(p);
          });
        } else if (f.nodeType === 1) {
          const c = f.cloneNode(false); alvo.appendChild(c); anda(f, c);
        }
      });
    })(el, frag);
    el.textContent = '';
    el.appendChild(frag);
    return saida;
  }

  function ir(alvo) {
    if (!alvo) return;
    // phone: "Book" lands on the form itself, just under the header
    if (alvo.id === 'book' && window.innerWidth <= 900) {
      // the form's layout position (offsetTop ignores the reveal transform it may still carry)
      const y = alvo.getBoundingClientRect().top + window.scrollY + $('#ag').offsetTop - (parseFloat(getComputedStyle(html).getPropertyValue('--h-head')) || 64) - 12;
      if (lenis) lenis.scrollTo(y, { duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4) });
      else window.scrollTo({ top: y, behavior: reduz ? 'auto' : 'smooth' });
      return;
    }
    if (lenis) lenis.scrollTo(alvo, { duration: 1.15, easing: t => 1 - Math.pow(1 - t, 4) });
    else alvo.scrollIntoView({ behavior: reduz ? 'auto' : 'smooth', block: 'start' });
  }
  function travar(sim) {
    html.classList.toggle('trava', sim);
    if (lenis) sim ? lenis.stop() : lenis.start();
  }

  /* ---------------------------------------------------------
     1. build the services and the ribbon from data.js
     --------------------------------------------------------- */
  const numero = it => D.services.indexOf(it) + 1;
  const capDe = id => D.chapters.find(c => c.id === id);
  const porId = id => D.services.find(s => s.id === id);

  function fxHTML(id) {
    if (id === 'packages') return '<div class="cap-fx fx-risca" aria-hidden="true"><i></i></div>';
    if (id === 'haircuts') return '<div class="cap-fx fx-piso" aria-hidden="true"><i></i></div>';
    let s = '';
    for (let i = 0; i < 6; i++) s += `<i style="--x:${(6 + i * 15 + Math.random() * 6).toFixed(1)}%;--w:${(60 + Math.random() * 80).toFixed(0)}px;--d:${(9 + Math.random() * 6).toFixed(1)}s;--a:-${(Math.random() * 12).toFixed(1)}s"></i>`;
    return `<div class="cap-fx fx-vapor" aria-hidden="true">${s}</div>`;
  }
  const cardHTML = it => `
    <a class="card" href="#${it.id}" data-id="${it.id}">
      <span class="poste card-poste" aria-hidden="true"><i></i></span>
      <span class="card-n">No. ${dois(numero(it))}</span>
      <span class="card-nome">${it.name}</span>
      <span class="card-desc">${it.desc}</span>
      ${it.chapter === 'packages' ? `<span class="card-lista">${it.points.map(p => `<span>${p}</span>`).join('')}</span>` : ''}
    </a>`;

  $('#caps').innerHTML = D.chapters.map((c, ci) => {
    const itens = D.services.filter(s => s.chapter === c.id);
    return `
    <article class="cap" id="cap-${c.id}" data-secao="${c.id}">
      ${fxHTML(c.id)}
      <div class="cap-topo">
        <div class="cap-capa">${foto(c.cover, '(max-width:900px) 78vw, 520px', c.coverAlt, true)}<i class="cap-toalha"></i></div>
        <div class="cap-txt">
          <span class="cap-n">Chapter ${ci + 1} · ${itens.length} services</span>
          <h3 class="rv">${c.name}</h3>
          <p class="cap-frase rv-b">${c.phrase}</p>
          <p class="cap-p rv-b">${c.text}</p>
        </div>
      </div>
      <div class="grade">${itens.map(cardHTML).join('')}</div>
    </article>`;
  }).join('');

  $('#faixa').innerHTML = (function () {
    const poste = '<span class="poste"><i></i></span>';
    const nomes = D.services.map((s, i) => (i % 3 === 1 ? `<em>${s.name}</em>` : `<span>${s.name}</span>`) + poste).join('');
    return `<div>${nomes}${nomes}</div>`;
  })();

  ligarPh(doc);

  /* open now? (New York time) and today's row in the hours */
  function pintaHoje() {
    const s = A.situacao(), el = $('#hoje');
    if (!el) return;
    let t = 'Open every day', sub = '981 Lexington Ave.';
    if (s.open) { t = 'Open now'; sub = `Until ${A.horaCurta(s.until)}, New York time`; }
    else if (s.date) {
      t = 'Closed now';
      sub = `Opens ${s.today ? 'today' : s.tomorrow ? 'tomorrow' : A.fData(s.date, { weekday: 'long' })} at ${A.horaCurta(s.from)}`;
    }
    el.classList.toggle('fechado', !s.open);
    $('#hoje-tit').textContent = t;
    $('#hoje-sub').textContent = sub;
    const dia = String(A.diaSemana(A.agora().date));
    $$('#horas li').forEach(li => li.classList.toggle('hoje-linha', li.dataset.dias.split(',').indexOf(dia) >= 0));
  }
  pintaHoje();
  setInterval(pintaHoje, 60000);

  /* ---------------------------------------------------------
     smooth scroll (Lenis) and header
     --------------------------------------------------------- */
  if (window.Lenis && !reduz) {
    lenis = new window.Lenis({ lerp: 0.1, smoothWheel: true });
    if (G && ST) {
      lenis.on('scroll', ST.update);
      G.ticker.add(t => lenis.raf(t * 1000));
      G.ticker.lagSmoothing(0);
    } else {
      (function quadro(t) { lenis.raf(t); requestAnimationFrame(quadro); })(0);
    }
  }

  const topo = $('#topo-bar');
  function aoRolar() {
    const y = window.scrollY || 0;
    topo.classList.toggle('rolou', y > 40);
    topo.classList.toggle('apos-hero', y > window.innerHeight * 0.7);
  }
  window.addEventListener('scroll', aoRolar, { passive: true });
  aoRolar();

  // background effects run only while their section is on screen
  const comFx = $$('.hero, .manif, .cap, .faixa, .rit, .ags');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => e.target.classList.toggle('fx-on', e.isIntersecting)), { rootMargin: '80px' });
    comFx.forEach(s => io.observe(s));
  } else comFx.forEach(s => s.classList.add('fx-on'));

  /* ---------------------------------------------------------
     full-screen menu (phone) and in-page links
     --------------------------------------------------------- */
  const hamb = $('#hamb'), mob = $('#mob');
  mob.inert = true;
  function menu(abre) {
    mob.classList.toggle('on', abre);
    mob.inert = !abre;
    mob.setAttribute('aria-hidden', String(!abre));
    hamb.setAttribute('aria-expanded', String(abre));
    hamb.setAttribute('aria-label', abre ? 'Close the menu' : 'Open the menu');
    topo.classList.toggle('menu-on', abre);
    travar(abre);
    if (abre) setTimeout(() => { const a = $('nav a', mob); if (a) a.focus({ preventScroll: true }); }, 80);
  }
  hamb.addEventListener('click', () => menu(!mob.classList.contains('on')));

  doc.addEventListener('click', e => {
    const a = e.target.closest && e.target.closest('a[data-ir]');
    if (!a) return;
    const alvo = $(a.getAttribute('href'));
    if (!alvo) return;
    e.preventDefault();
    if (mob.classList.contains('on')) menu(false);
    ir(alvo);
  });

  // light or dark: the choice stays on this device
  const btModo = $('#modo'), metaCor = $('meta[name="theme-color"]');
  function pintaModo() {
    const escuro = html.getAttribute('data-modo') === 'escuro';
    btModo.setAttribute('aria-label', escuro ? 'Switch to the light version' : 'Switch to the dark version');
    if (metaCor) metaCor.setAttribute('content', escuro ? '#0E2019' : '#F7F2E9');
  }
  btModo.addEventListener('click', () => {
    const novo = html.getAttribute('data-modo') === 'escuro' ? 'claro' : 'escuro';
    const aplica = () => { html.setAttribute('data-modo', novo); pintaModo(); ligarPh(doc); if (ST) ST.refresh(); };
    try { localStorage.setItem('york-tema', novo); } catch (err) { /* no storage: this visit only */ }
    if (!doc.startViewTransition || reduz) { aplica(); return; }
    // the new version sweeps in on the diagonal, like the stripes of the pole
    doc.startViewTransition(aplica).ready.then(() => {
      html.animate({ clipPath: ['polygon(0 0, 0 0, 0 0)', 'polygon(0 0, 220% 0, 0 220%)'] },
        { duration: 760, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  });
  pintaModo();

  // chapter bar
  const barra = $('#barra'), botoesBarra = $$('button', barra);
  function ativaCap(i) {
    barra.style.setProperty('--k', i);
    botoesBarra.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-current', k === i ? 'true' : 'false'); });
  }
  botoesBarra.forEach(b => b.addEventListener('click', () => ir($('#cap-' + b.dataset.cap))));
  if (!(G && ST) && 'IntersectionObserver' in window) {
    const ioCap = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) ativaCap($$('.cap').indexOf(e.target)); }), { rootMargin: '-45% 0px -45% 0px' });
    $$('.cap').forEach(c => ioCap.observe(c));
  }

  /* ---------------------------------------------------------
     3. opening (plays after the film)
     --------------------------------------------------------- */
  let tlHero = null;
  if (anima) {
    tlHero = G.timeline({ paused: true, defaults: { ease: 'power4.out' } })
      .fromTo('.hero-oval', { scale: 0.86, rotation: -4 }, { scale: 1, rotation: 0, duration: 1.3, ease: 'power3.out' }, 0)
      .fromTo('.hero-oval img', { scale: 1.22 }, { scale: 1, duration: 2, ease: 'power2.out' }, 0)
      .fromTo('.hero-tit .lin-in', { yPercent: 108 }, { yPercent: 0, duration: 1.05, stagger: 0.1 }, 0.15)
      .fromTo('.hero-etq', { opacity: 0.01, y: 14 }, { opacity: 1, y: 0, duration: 0.9 }, 0.3)
      .fromTo('.hero-poste', { scaleY: 0 }, { scaleY: 1, duration: 1.1, ease: 'power3.inOut' }, 0.4)
      .fromTo('.hero-p, .hero-bts', { opacity: 0.01, y: 26 }, { opacity: 1, y: 0, duration: 1, stagger: 0.1 }, 0.7)
      .fromTo('.nums > div', { opacity: 0.01, y: 24 }, { opacity: 1, y: 0, duration: 0.9, stagger: 0.08 }, 0.95)
      .fromTo('.hoje', { opacity: 0.01, x: 30 }, { opacity: 1, x: 0, duration: 0.9 }, 1.05)
      .fromTo('.topo', { yPercent: -100 }, { yPercent: 0, duration: 0.7 }, 0.05);   // the header (and its Book button) arrives first
  }

  /* ---------------------------------------------------------
     2. loading (real progress) + opening film, once per session
     Every wait has a deadline, and a watchdog ends the film like "Skip" does.
     --------------------------------------------------------- */
  function vinheta() {
    const ld = $('#loader');
    if (!ld) return Promise.resolve();
    const tocaHero = () => { if (tlHero) tlHero.play(); };
    if (!G) { ld.remove(); return Promise.resolve(); }
    // ?sem-vinheta in the address skips it (used to measure the page itself)
    if (/[?&]sem-vinheta\b/.test(location.search)) { ld.remove(); tocaHero(); return Promise.resolve(); }

    let jaViu = false;
    try { jaViu = sessionStorage.getItem('york-vinheta') === '1'; sessionStorage.setItem('york-vinheta', '1'); } catch (e) { /* no storage: plays every time */ }
    if (jaViu) { ld.remove(); tocaHero(); return Promise.resolve(); }

    // what "ready" means: fonts, the opening photo and the emblem decoded, two calm frames
    const heroImg = $$('.hero-oval img').filter(i => getComputedStyle(i).display !== 'none')[0];
    const decod = img => !img ? Promise.resolve() : (img.decode ? img.decode().catch(() => {}) : new Promise(r => { if (img.complete) r(); else { img.onload = img.onerror = r; } }));
    const quadros = () => new Promise(r => {
      let ant = performance.now(), bons = 0;
      (function q(t) { bons = t - ant < 50 ? bons + 1 : 0; ant = t; if (bons >= 2) r(); else requestAnimationFrame(q); })(ant);
    });
    const tarefas = [doc.fonts && doc.fonts.ready ? doc.fonts.ready : Promise.resolve(), decod(heroImg), decod($('.ld-emblema')), quadros()];
    let feitas = 0;
    tarefas.forEach(p => p.then(() => { feitas++; }));
    // budget: the whole film fits in 2.5 s on the computer and 2 s on the phone (counted from the first byte)
    const cel = window.innerWidth <= 900;
    const T = cel
      ? { conta: 0.4, prazo: 800, vigia: 2100, poste: 0.35, nome: 0.1, emb: [0, 0.3], entra: [0.2, 0.26, 0.02], sai: [0.28, 0.02] }
      : { conta: 0.5, prazo: 900, vigia: 2400, poste: 0.4, nome: 0.12, emb: [0.05, 0.35], entra: [0.3, 0.28, 0.022], sai: [0.3, 0.022] };
    const prazo = new Promise(r => setTimeout(r, T.prazo));
    const pronto = Promise.race([Promise.all(tarefas), prazo]);

    if (reduz) {
      return pronto.then(() => new Promise(r => {
        ld.style.transition = 'opacity .5s';
        ld.style.opacity = '0';
        setTimeout(() => { ld.remove(); r(); }, 520);
      }));
    }

    travar(true);
    // stripes of the pole, used to sweep the film away
    const faixas = doc.createElement('div');
    faixas.className = 'ld-listras';
    faixas.setAttribute('aria-hidden', 'true');
    faixas.innerHTML = '<div class="listras-in"><i></i><i></i><i></i><i></i><i></i><i></i><i></i></div>';
    ld.appendChild(faixas);
    const bandas = $$('i', faixas);
    G.set(bandas, { x: 0, xPercent: -101 });

    let acabou = false, resolver = null;
    const fimP = new Promise(r => { resolver = r; });
    const num = $('#ld-num'), barraB = $('#ld-barra');
    const t0 = performance.now();
    let vis = 0, tudo = false;
    pronto.then(() => { tudo = true; });

    const entrada = G.timeline({ defaults: { ease: 'power3.out' } })
      .fromTo('.ld-poste', { scaleY: 0 }, { scaleY: 1, duration: T.poste, ease: 'power3.inOut' }, 0)
      .to('.ld-nome span', { y: 0, duration: 0.5 }, T.nome)
      .to('.ld-sub', { opacity: 1, duration: 0.3 }, T.nome + 0.15);

    function conta() {
      if (acabou) return;
      const t = (performance.now() - t0) / 1000;
      const alvo = tudo ? 100 : Math.min(96, (feitas / tarefas.length) * 100);
      const teto = Math.min(100, (t / T.conta) * 100);        // the count never jumps: it takes at least T.conta to reach 100
      vis += (Math.min(alvo, teto) - vis) * 0.3;
      if (tudo && t >= T.conta && vis > 98) vis = 100;
      num.textContent = Math.round(vis);
      barraB.style.transform = `scaleX(${vis / 100})`;
      if (vis >= 100) { G.ticker.remove(conta); filme(); }
    }
    G.ticker.add(conta);

    let tlFilme = null;
    function filme() {
      if (acabou) return;
      tlFilme = G.timeline({ defaults: { ease: 'power3.inOut' } })
        .to('.ld-base', { opacity: 0, y: 12, duration: 0.25, ease: 'power2.in' }, 0)
        .to('.ld-poste', { scaleY: 0, transformOrigin: '50% 0%', duration: 0.3 }, 0)
        .fromTo('.ld-emblema', { opacity: 0, scale: 0.88, rotation: -4 }, { opacity: 1, scale: 1, rotation: 0, duration: T.emb[1], ease: 'power3.out' }, T.emb[0])
        .to(bandas, { xPercent: 0, duration: T.entra[1], stagger: T.entra[2] }, T.entra[0])
        .add(() => {
          ld.style.background = 'transparent';
          $$('.ld-palco, .ld-nome, .ld-sub, .ld-base, .ld-pular', ld).forEach(e => { e.style.visibility = 'hidden'; });
          tocaHero();
        })
        .to(bandas, { xPercent: 101, duration: T.sai[0], stagger: T.sai[1] })
        .add(sair);
    }
    function sair() {
      if (acabou) return;
      acabou = true;
      G.ticker.remove(conta);
      ld.remove();
      resolver();
    }
    // Skip: ends now, from any point
    function pular() {
      if (acabou) return;
      G.ticker.remove(conta);
      if (tlFilme) tlFilme.kill();
      entrada.kill();
      acabou = true;
      tocaHero();
      G.to(ld, { opacity: 0, duration: 0.3, onComplete: () => { ld.remove(); resolver(); } });
    }
    $('#ld-pular').addEventListener('click', pular);
    setTimeout(pular, T.vigia);         // watchdog: the film never holds the page
    return fimP.then(() => travar(false));
  }

  /* ---------------------------------------------------------
     4. scroll-driven animations
     --------------------------------------------------------- */
  function rolagens() {
    const mm = G.matchMedia();

    // computer: the opening stays put while the red band rises over it
    mm.add('(min-width: 901px)', () => {
      ST.create({ trigger: '.hero', start: 'top top', end: 'bottom top', pin: true, pinSpacing: false, anticipatePin: 1 });
      G.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
        .to('.hero-in', { yPercent: -12, opacity: 0, ease: 'none' }, 0)
        .to('.hero-palco', { yPercent: 8, ease: 'none' }, 0)
        .to('.hero-faixa', { opacity: 0, y: -40, ease: 'none' }, 0);
    });

    // manifesto: word by word with the scroll; the pole slides against it
    const pals = dividir($('#manif-txt'), false);
    G.fromTo(pals, { opacity: 0.25 }, { opacity: 1, stagger: 0.08, ease: 'none', scrollTrigger: { trigger: '#manif-txt', start: 'top 82%', end: 'center 45%', scrub: true } });
    G.fromTo('.manif-poste', { y: 70 }, { y: -70, ease: 'none', scrollTrigger: { trigger: '.manif', start: 'top bottom', end: 'bottom top', scrub: true } });
    G.fromTo('.manif-ass', { opacity: 0, y: 20 }, { opacity: 1, y: 0, duration: 0.8, ease: 'power3.out', scrollTrigger: { trigger: '.manif-ass', start: 'top 92%', once: true } });

    // titles: words rise out of a mask
    $$('.rv').forEach(el => {
      const p = dividir(el, false);
      G.set(p, { yPercent: 118 });
      ST.create({ trigger: el, start: 'top 90%', once: true, onEnter: () => G.to(p, { yPercent: 0, duration: 0.95, ease: 'power4.out', stagger: 0.04 }) });
    });
    G.set('.rv-b', { opacity: 0, y: 28 });
    ST.batch('.rv-b', { start: 'top 92%', once: true, onEnter: b => G.to(b, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.09 }) });

    // chapters: the towel slides off the photo, the tiles are laid one by one
    $$('.cap').forEach((cap, i) => {
      const capa = $('.cap-capa', cap);
      G.fromTo($('.ph', capa), { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: capa, start: 'top bottom', end: 'bottom top', scrub: true } });
      G.to($('.cap-toalha', cap), { xPercent: i % 2 ? -101 : 101, duration: 1.3, ease: 'power4.inOut', scrollTrigger: { trigger: capa, start: 'top 84%', once: true } });
      const cards = $$('.card', cap);
      G.set(cards, { opacity: 0, y: 46, rotation: -1.6 });
      ST.batch(cards, { start: 'top 94%', once: true, onEnter: b => G.to(b, { opacity: 1, y: 0, rotation: 0, duration: 0.85, ease: 'power3.out', stagger: 0.07, clearProps: 'transform' }) });
      ST.create({ trigger: cap, start: 'top 55%', end: 'bottom 55%', onToggle: s => { if (s.isActive) ativaCap(i); } });
    });

    // the shave: on the computer the scroll turns sideways
    mm.add('(min-width: 901px)', () => {
      const trilho = $('#rit-trilho');
      const dist = () => Math.max(0, trilho.scrollWidth - window.innerWidth);
      G.to(trilho, { x: () => -dist(), ease: 'none', scrollTrigger: { id: 'rit', trigger: '.rit', start: 'top top', end: () => '+=' + dist(), pin: '.rit-fixo', anticipatePin: 1, scrub: true, invalidateOnRefresh: true } });
      G.fromTo('.passo-foto img', { scale: 1.18 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.rit', start: 'top top', end: () => '+=' + dist(), scrub: true } });
      // keyboard: a focused card still off screen scrolls into view
      const aoFocar = e => {
        const st = ST.getById('rit'), d = dist();
        if (!st || !d) return;
        const falta = e.target.getBoundingClientRect().right - trilho.getBoundingClientRect().left - (window.innerWidth - 48);
        const y = st.start + Math.min(1, Math.max(0, falta / d)) * (st.end - st.start);
        if (lenis) lenis.scrollTo(y, { immediate: true }); else window.scrollTo(0, y);
      };
      trilho.addEventListener('focusin', aoFocar);
      return () => trilho.removeEventListener('focusin', aoFocar);
    });
    mm.add('(max-width: 900px)', () => {
      G.set('.passo', { opacity: 0, y: 50 });
      ST.batch('.passo', { start: 'top 92%', once: true, onEnter: b => G.to(b, { opacity: 1, y: 0, duration: 1, ease: 'power3.out', stagger: 0.1 }) });
      return () => G.set('.passo', { clearProps: 'opacity,transform' });
    });

    // the shop: the emblem is hung like a plaque, the hours come in line by line
    G.fromTo('.loja-emblema', { y: 60, rotation: -5, opacity: 0 }, { y: 0, rotation: 0, opacity: 1, duration: 1.4, ease: 'power3.out', scrollTrigger: { trigger: '.loja-placa', start: 'top 85%', once: true } });
    G.fromTo('.horas li', { x: -24, opacity: 0 }, { x: 0, opacity: 1, duration: 0.7, stagger: 0.08, ease: 'power3.out', scrollTrigger: { trigger: '.horas', start: 'top 90%', once: true } });
    G.fromTo('.marcas li', { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.7, stagger: 0.07, ease: 'power3.out', scrollTrigger: { trigger: '.marcas', start: 'top 92%', once: true } });

    // booking: the card rises like the cape over the chair; footer name
    G.fromTo('.ag', { y: 80, opacity: 0 }, { y: 0, opacity: 1, duration: 1.2, ease: 'power3.out', scrollTrigger: { trigger: '.ag', start: 'top 90%', once: true } });
    G.fromTo('.rod-nome span', { yPercent: 70 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.rod-nome', start: 'top bottom', end: 'bottom bottom', scrub: true } });

    window.addEventListener('load', () => ST.refresh());
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(() => ST.refresh());
  }

  /* ---------------------------------------------------------
     5. magnetic buttons, the opening follows the mouse, razor cursor (mouse only)
     --------------------------------------------------------- */
  function mouse() {
    $$('[data-ima]').forEach(b => {
      const x = G.quickTo(b, 'x', { duration: 0.5, ease: 'power3' });
      const y = G.quickTo(b, 'y', { duration: 0.5, ease: 'power3' });
      b.addEventListener('mousemove', e => {
        const r = b.getBoundingClientRect();
        x((e.clientX - r.left - r.width / 2) * 0.26);
        y((e.clientY - r.top - r.height / 2) * 0.38);
      });
      b.addEventListener('mouseleave', () => { x(0); y(0); });
    });

    const ox = G.quickTo('.hero-oval', 'x', { duration: 1.2, ease: 'power3' });
    const oy = G.quickTo('.hero-oval', 'y', { duration: 1.2, ease: 'power3' });
    const px = G.quickTo('.hero-poste', 'x', { duration: 1.6, ease: 'power3' });
    $('.hero').addEventListener('mousemove', e => {
      const nx = e.clientX / window.innerWidth - 0.5, ny = e.clientY / window.innerHeight - 0.5;
      ox(nx * -18); oy(ny * -12); px(nx * 22);
    });

    // the razor: closed, it waits; over a service it opens
    const cur = $('#cur');
    html.classList.add('tem-cur');
    const cx = G.quickTo(cur, 'x', { duration: 0.18, ease: 'power3' });
    const cy = G.quickTo(cur, 'y', { duration: 0.18, ease: 'power3' });
    window.addEventListener('mousemove', e => { cx(e.clientX); cy(e.clientY); }, { passive: true });
    doc.addEventListener('mouseover', e => {
      const t = e.target;
      cur.classList.toggle('on', !!(t && t.closest && t.closest('.card')));
    });
    doc.addEventListener('mouseleave', () => cur.classList.remove('on'));
  }

  /* ---------------------------------------------------------
     6. service detail (address #service-id)
     --------------------------------------------------------- */
  const det = $('#det');
  const fundoDoSite = [$('#conteudo'), topo, $('.rod')];
  const bandasDet = $$('#det-listras i');
  let aberto = null, empurrou = false, ultimoFoco = null, detTl = null, aoFechar = null;

  $('#det-fichas').innerHTML = D.services.map((s, i) =>
    `<button type="button" class="ficha${i > 0 && s.chapter !== D.services[i - 1].chapter ? ' nova-sec' : ''}" data-ficha="${s.id}" aria-label="${esc(s.name)}">${dois(i + 1)}</button>`).join('');
  if (G) G.set(bandasDet, { x: 0, xPercent: -101 });
  else $('.det-listras').style.display = 'none';

  function preencher(it) {
    const cap = capDe(it.chapter), daSec = D.services.filter(s => s.chapter === it.chapter);
    det.dataset.cap = it.chapter;
    $('#det-sec').textContent = `No. ${dois(numero(it))} · ${cap.name} · ${daSec.indexOf(it) + 1} of ${daSec.length}`;
    const nome = $('#det-nome');
    nome.setAttribute('aria-label', it.name);
    nome.innerHTML = '<span aria-hidden="true"></span>';
    nome.firstChild.textContent = it.name;
    const pals = dividir(nome.firstChild, false);
    $('#det-desc').textContent = it.desc;
    $('#det-dest').innerHTML = it.points.map((p, i) => `<li><i>${dois(i + 1)}</i>${p}</li>`).join('');
    $('#det-img').innerHTML = foto(it.photo, '(max-width:900px) 46vw, 440px', D.photoAlt[it.photo], false);
    ligarPh($('#det-img'));
    $('#det-ligar').href = 'tel:' + D.phones[0].tel;
    $$('.ficha').forEach(f => {
      const sim = f.dataset.ficha === it.id;
      f.setAttribute('aria-current', sim ? 'true' : 'false');
      // centring the active number reads layout: done in the next frame, after this tap has painted
      if (sim) requestAnimationFrame(() => { const w = $('#det-fichas'); w.scrollLeft = f.offsetLeft - w.clientWidth / 2 + f.offsetWidth / 2; });
    });
    doc.title = `${it.name} | ${D.brand}`;
    return pals;
  }

  const conteudoDet = '#det-sec, #det-desc, #det-dest li, .det-preco, .det-acoes';
  function abrir(it) {
    aberto = it;
    ultimoFoco = doc.activeElement;
    const pals = preencher(it);
    det.hidden = false;
    travar(true);
    // the page behind goes inert in the next frame: the style pass for the whole page stays off the tap's frame
    requestAnimationFrame(() => { if (aberto) fundoDoSite.forEach(el => { el.inert = true; }); });
    $('#det-rola').scrollTop = 0;

    if (!anima) {
      G && G.set('#det-fundo, #det-rola, .det-x, .det-nav', { opacity: 1 });
    } else {
      if (detTl) detTl.kill();
      G.set('#det-fundo, #det-rola, .det-x, .det-nav', { opacity: 0 });
      G.set(bandasDet, { xPercent: -101 });
      G.set(pals, { yPercent: 112 });
      G.set(conteudoDet, { opacity: 0, y: 18 });
      G.set('.det-oval', { scale: 0.9, rotation: -4, opacity: 0 });
      detTl = G.timeline({ defaults: { ease: 'power3.inOut' } })
        .to(bandasDet, { xPercent: 0, duration: 0.42, stagger: 0.035 })
        .set('#det-fundo, #det-rola', { opacity: 1 })
        .to(bandasDet, { xPercent: 101, duration: 0.5, stagger: 0.035 })
        .to('.det-oval', { scale: 1, rotation: 0, opacity: 1, duration: 0.9, ease: 'power3.out' }, '-=0.45')
        .to(pals, { yPercent: 0, duration: 0.75, stagger: 0.05, ease: 'power4.out' }, '<0.05')
        .to(conteudoDet, { opacity: 1, y: 0, duration: 0.55, stagger: 0.045, ease: 'power3.out' }, '<0.15')
        .to('.det-x, .det-nav', { opacity: 1, duration: 0.4, ease: 'power2.out' }, '<0.1');
    }
    setTimeout(() => { if (aberto) $('#det-x').focus({ preventScroll: true }); }, anima ? 650 : 0);
  }

  function trocar(it, sentido) {
    aberto = it;
    if (!anima) { preencher(it); $('#det-rola').scrollTop = 0; return; }
    if (detTl) detTl.progress(1);
    detTl = G.timeline()
      .to('.det-comanda > *, .det-oval', { opacity: 0, x: -30 * sentido, duration: 0.24, ease: 'power2.in', stagger: 0.012 })
      .add(() => {
        const pals = preencher(it);
        $('#det-rola').scrollTop = 0;
        G.set('.det-nome', { opacity: 1, x: 0 });
        G.fromTo(pals, { yPercent: 112 }, { yPercent: 0, duration: 0.7, stagger: 0.045, ease: 'power4.out' });
        G.fromTo('#det-sec, #det-desc, #det-dest, .det-preco, .det-acoes, .det-oval', { opacity: 0, x: 30 * sentido }, { opacity: 1, x: 0, duration: 0.55, stagger: 0.04, ease: 'power3.out' });
        G.set('#det-dest li', { opacity: 1, y: 0 });
      });
  }

  function fechar() {
    if (!aberto) return;
    aberto = null; empurrou = false;
    doc.title = tituloBase;
    const fim = () => {
      det.hidden = true;
      travar(false);
      fundoDoSite.forEach(el => { el.inert = false; });
      if (ultimoFoco && ultimoFoco.focus) ultimoFoco.focus({ preventScroll: true });
      if (aoFechar) { const f = aoFechar; aoFechar = null; f(); }
    };
    if (!anima) return fim();
    if (detTl) detTl.kill();
    G.set(bandasDet, { xPercent: 101 });
    detTl = G.timeline({ onComplete: fim, defaults: { ease: 'power3.inOut' } })
      .to('.det-x, .det-nav', { opacity: 0, duration: 0.2 })
      .to(bandasDet, { xPercent: 0, duration: 0.38, stagger: -0.03 }, 0)
      .set('#det-fundo, #det-rola', { opacity: 0 })
      .to(bandasDet, { xPercent: -101, duration: 0.42, stagger: -0.03 });
  }

  function sincroniza() {
    let id = '';
    try { id = decodeURIComponent(location.hash.slice(1)); } catch (e) { id = ''; }
    const it = porId(id);
    if (it) { if (!aberto) abrir(it); else if (aberto !== it) trocar(it, 1); }
    else if (aberto) fechar();
  }
  function pedirFechar() {
    if (empurrou) history.back();
    else { history.replaceState(null, '', location.pathname + location.search); sincroniza(); }
  }
  function irPara(it, sentido) {
    if (!aberto || it === aberto) return;
    history.replaceState({ det: it.id }, '', '#' + it.id);
    trocar(it, sentido);
  }
  function vizinho(passo) {
    if (!aberto) return;
    const n = D.services.length;
    irPara(D.services[(D.services.indexOf(aberto) + passo + n) % n], passo);
  }

  doc.addEventListener('click', e => {
    const card = e.target.closest && e.target.closest('.card');
    if (!card) return;
    e.preventDefault();
    history.pushState({ det: card.dataset.id }, '', '#' + card.dataset.id);
    empurrou = true;
    sincroniza();
  });
  window.addEventListener('popstate', sincroniza);
  window.addEventListener('hashchange', sincroniza);

  $('#det-x').addEventListener('click', pedirFechar);
  $('#det-ant').addEventListener('click', () => vizinho(-1));
  $('#det-prox').addEventListener('click', () => vizinho(1));
  $('#det-fichas').addEventListener('click', e => {
    const f = e.target.closest('.ficha');
    if (!f || !aberto) return;
    const it = porId(f.dataset.ficha);
    irPara(it, D.services.indexOf(it) > D.services.indexOf(aberto) ? 1 : -1);
  });
  $('#det-agendar').addEventListener('click', e => {
    e.preventDefault();
    const it = aberto;
    aoFechar = () => { escolherServico(it); ir($('#book')); };
    pedirFechar();
  });

  doc.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if (aberto) pedirFechar();
      else if (mob.classList.contains('on')) { menu(false); hamb.focus(); }
      return;
    }
    if (!aberto) return;
    if (e.key === 'ArrowRight') vizinho(1);
    else if (e.key === 'ArrowLeft') vizinho(-1);
    else if (e.key === 'Tab') {
      const f = $$('a[href], button', det).filter(x => x.offsetParent !== null);
      if (!f.length) return;
      const a = f[0], z = f[f.length - 1];
      if (e.shiftKey && doc.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && doc.activeElement === z) { e.preventDefault(); a.focus(); }
    }
  });

  // a swipe moves to the next service
  (function () {
    let t = null;
    det.addEventListener('touchstart', e => { const p = e.changedTouches[0]; t = { x: p.clientX, y: p.clientY, nav: !!e.target.closest('.det-nav') }; }, { passive: true });
    det.addEventListener('touchend', e => {
      if (!t || t.nav) { t = null; return; }
      const p = e.changedTouches[0], dx = p.clientX - t.x, dy = p.clientY - t.y;
      t = null;
      if (Math.abs(dx) > 64 && Math.abs(dx) > Math.abs(dy) * 1.6) vizinho(dx < 0 ? 1 : -1);
    }, { passive: true });
  })();

  /* ---------------------------------------------------------
     7. booking: service → day → time → details → confirm
     Saved in this browser (preview) with status "pending"; the staff area reads the same list.
     --------------------------------------------------------- */
  const ag = { passo: 1, aba: D.chapters[0].id, serv: null, dia: null, hora: null, dias: [], feito: null };
  const elAg = $('#ag'), elErro = $('#ag-erro');

  function pintaServico() {
    $('#ag-abas').innerHTML = D.chapters.map(c => `<button type="button" class="chip${c.id === ag.aba ? ' on' : ''}" data-aba="${c.id}" aria-pressed="${c.id === ag.aba}">${c.name}</button>`).join('');
    $('#ag-opcoes').innerHTML = D.services.filter(s => s.chapter === ag.aba)
      .map(s => `<button type="button" class="chip${s.id === ag.serv ? ' on' : ''}" data-serv="${s.id}" aria-pressed="${s.id === ag.serv}">${s.name}</button>`).join('');
  }
  function pintaDias() {
    ag.dias = A.diasAbertos(D.daysAhead);
    if (!ag.dias.length) {
      $('#ag-dias').innerHTML = '';
      $('#ag-horas').innerHTML = `<p class="ag-nota">No free times online in the next days. Please call ${D.phones[0].text}.</p>`;
      return;
    }
    if (!ag.dia || !ag.dias.some(d => d.date === ag.dia)) ag.dia = ag.dias[0].date;
    $('#ag-dias').innerHTML = ag.dias.map(d => `<button type="button" class="dia${d.date === ag.dia ? ' on' : ''}" data-dia="${d.date}" aria-pressed="${d.date === ag.dia}" aria-label="${A.dataLonga(d.date)}">${A.fData(d.date, { weekday: 'short' })}<b>${A.fData(d.date, { day: 'numeric' })}</b>${A.fData(d.date, { month: 'short' })}</button>`).join('');
    const livres = ag.dias.find(d => d.date === ag.dia).free;
    if (livres.indexOf(ag.hora) < 0) ag.hora = null;
    $('#ag-horas').innerHTML = livres.map(t => `<button type="button" class="chip${t === ag.hora ? ' on' : ''}" data-hora="${t}" aria-pressed="${t === ag.hora}">${A.hora(t)}</button>`).join('');
  }
  const servAtual = () => porId(ag.serv);
  const telDigitos = v => { let n = v.replace(/\D/g, ''); if (n.length === 11 && n[0] === '1') n = n.slice(1); return n; };
  function linhas(b) {
    return [['Service', b.serviceName], ['Day', A.dataLonga(b.date)], ['Time', A.hora(b.time) + ', New York time'], ['Name', b.name], ['Phone', b.phone], ['Email', b.email]];
  }
  function pintaDl(dl, ls) {
    dl.textContent = '';
    ls.forEach(l => {
      const dt = doc.createElement('dt'), dd = doc.createElement('dd');
      dt.textContent = l[0]; dd.textContent = l[1];
      dl.appendChild(dt); dl.appendChild(dd);
    });
  }
  function rascunho() {
    const s = servAtual();
    return { service: s.id, serviceName: s.name, date: ag.dia, time: ag.hora, name: $('#ag-nome').value.trim(), phone: $('#ag-tel').value.trim(), email: $('#ag-email').value.trim() };
  }
  function mostrar(passo, comFoco) {
    ag.passo = passo;
    elErro.textContent = '';
    $$('.ag-tela', elAg).forEach(t => t.classList.toggle('on', +t.dataset.passo === passo));
    $$('.ag-passos li', elAg).forEach((li, i) => {
      li.classList.toggle('on', i + 1 === passo); li.classList.toggle('feito', i + 1 < passo);
      if (i + 1 === passo) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    $('#ag-nav').hidden = passo === 5;
    $('#ag-volta').style.visibility = passo === 1 ? 'hidden' : 'visible';
    $('#ag-segue').firstChild.textContent = passo === 4 ? 'Request this time ' : 'Continue ';
    if (passo === 1) pintaServico();
    if (passo === 2) pintaDias();
    if (passo === 4) pintaDl($('#ag-resumo'), linhas(rascunho()));
    if (comFoco) { const h = $('.ag-tela.on h3', elAg); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }
  }
  function validar() {
    if (ag.passo === 1 && !ag.serv) return 'Pick a service to continue.';
    if (ag.passo === 2 && !ag.hora) return 'Pick a time to continue.';
    if (ag.passo === 3) {
      if ($('#ag-nome').value.trim().length < 2) return 'Please write your name.';
      if (telDigitos($('#ag-tel').value).length !== 10) return 'Check the phone number: 10 digits, area code first.';
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test($('#ag-email').value.trim())) return 'Check the email address.';
    }
    return '';
  }
  function confirmar() {
    const b = rascunho();
    if (A.passou(b.date, b.time) || !A.livre(b.date, b.time)) {
      ag.hora = null;
      mostrar(2, true);
      elErro.textContent = 'That time is no longer free. Please pick another.';
      return;
    }
    const r = A.criar(b);
    if (r.erro) { ag.hora = null; mostrar(2, true); elErro.textContent = 'That time is no longer free. Please pick another.'; return; }
    ag.feito = r.booking;
    pintaDl($('#ag-fim-resumo'), [['Reference', r.booking.id], ['Service', r.booking.serviceName], ['Day', A.dataLonga(r.booking.date)], ['Time', A.hora(r.booking.time)]]);
    $('#ag-fim-txt').textContent = r.memoria
      ? 'Status: pending. This browser blocks storage, so the request lasts only for this visit.'
      : 'Status: pending. In this preview it stays in this browser, and the staff area shows it.';
    mostrar(5, true);
  }
  function escolherServico(it) {
    if (!it) return;
    ag.aba = it.chapter; ag.serv = it.id;
    mostrar(2, false);
  }

  elAg.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('button');
    if (!b) return;
    if (b.dataset.aba) { ag.aba = b.dataset.aba; pintaServico(); elErro.textContent = ''; }
    else if (b.dataset.serv) { ag.serv = b.dataset.serv; pintaServico(); elErro.textContent = ''; }
    else if (b.dataset.dia) { ag.dia = b.dataset.dia; ag.hora = null; pintaDias(); }
    else if (b.dataset.hora) { ag.hora = b.dataset.hora; pintaDias(); elErro.textContent = ''; }
    else if (b.id === 'ag-volta') mostrar(Math.max(1, ag.passo - 1), true);
    else if (b.id === 'ag-segue') {
      const erro = validar();
      if (erro) { elErro.textContent = erro; return; }
      if (ag.passo === 4) confirmar(); else mostrar(ag.passo + 1, true);
    }
    else if (b.id === 'ag-novo') {
      ag.serv = null; ag.dia = null; ag.hora = null; ag.aba = D.chapters[0].id;
      ['#ag-nome', '#ag-tel', '#ag-email'].forEach(s => { $(s).value = ''; });
      mostrar(1, true);
    }
  });
  $('#ag-form').addEventListener('submit', e => e.preventDefault());
  $('#ag-form').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') { e.preventDefault(); $('#ag-segue').click(); } });
  $('#ag-tel').addEventListener('input', e => {
    const n = telDigitos(e.target.value).slice(0, 10);
    e.target.value = n.length > 6 ? `(${n.slice(0, 3)}) ${n.slice(3, 6)}-${n.slice(6)}` : n.length > 3 ? `(${n.slice(0, 3)}) ${n.slice(3)}` : n;
  });
  A.aoMudar(() => { if (ag.passo === 2) pintaDias(); });
  mostrar(1, false);

  /* ---------------------------------------------------------
     start
     --------------------------------------------------------- */
  if (anima) rolagens();
  if (anima && fino) mouse();
  vinheta().then(() => {
    html.classList.add('pronto');
    if (G && ST) ST.refresh();
    sincroniza();
  });
})();
