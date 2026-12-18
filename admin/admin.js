/* York Barber Shop · staff area (demo)
   Reads and changes the bookings saved in this browser by the site (same list, same key).
   No server, no password: the entrance is a demonstration. Every day and time is New York time. */
(function () {
  'use strict';
  const D = window.YORK, A = window.YORK_AGENDA;
  const doc = document, html = doc.documentElement;
  const $ = (s, c) => (c || doc).querySelector(s);
  const $$ = (s, c) => Array.prototype.slice.call((c || doc).querySelectorAll(s));
  const dois = n => String(n).padStart(2, '0');
  const ROTULO = { pending: 'Pending', confirmed: 'Confirmed', cancelled: 'Cancelled' };

  const est = { filtro: 'today', busca: '', dia: A.agora().date, vista: 'lista', remarcar: null, remDia: null, remHora: null };

  /* ---------- small helpers that never put user text into HTML ---------- */
  function el(tag, cls, texto) {
    const e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (texto !== undefined) e.textContent = texto;
    return e;
  }
  function aviso(txt) {
    const a = $('#aviso');
    a.textContent = txt;
    a.classList.add('on');
    clearTimeout(aviso.t);
    aviso.t = setTimeout(() => a.classList.remove('on'), 3200);
  }
  const hoje = () => A.agora().date;
  const rotuloDia = s => s === hoje() ? 'Today' : s === A.somaDias(hoje(), 1) ? 'Tomorrow' : s < hoje() ? 'Past' : '';

  /* ---------- theme ---------- */
  const btModo = $('#modo'), metaCor = $('meta[name="theme-color"]');
  function pintaModo() {
    const escuro = html.getAttribute('data-modo') === 'escuro';
    btModo.setAttribute('aria-label', escuro ? 'Switch to the light version' : 'Switch to the dark version');
    if (metaCor) metaCor.setAttribute('content', escuro ? '#0E2019' : '#F7F2E9');
  }
  btModo.addEventListener('click', () => {
    const novo = html.getAttribute('data-modo') === 'escuro' ? 'claro' : 'escuro';
    html.setAttribute('data-modo', novo);
    try { localStorage.setItem('york-tema', novo); } catch (e) { /* this visit only */ }
    pintaModo();
  });
  pintaModo();

  /* ---------- entrance (demonstration: no password field) ---------- */
  function abrirPainel(foco) {
    $('#entrada').hidden = true;
    $('#painel').hidden = false;
    try { sessionStorage.setItem('york-staff-demo', '1'); } catch (e) { /* fine */ }
    tudo();
    if (foco) $('#painel-tit').focus && ($('#painel-tit').tabIndex = -1, $('#painel-tit').focus());
  }
  $('#entrar').addEventListener('click', () => abrirPainel(true));
  let entrou = false;
  try { entrou = sessionStorage.getItem('york-staff-demo') === '1'; } catch (e) { entrou = false; }
  if (entrou) abrirPainel(false);

  /* ---------- the summary for today ---------- */
  function pintaResumo() {
    const h = hoje(), doDia = A.todos().filter(b => b.date === h);
    const n = st => doDia.filter(b => b.status === st).length;
    const dados = [
      ['t-tot', doDia.length - n('cancelled'), 'Booked today'],
      ['t-pend', n('pending'), 'Pending'],
      ['t-conf', n('confirmed'), 'Confirmed'],
      ['t-canc', n('cancelled'), 'Cancelled']
    ];
    const r = $('#resumo');
    r.textContent = '';
    dados.forEach(d => { const t = el('div', 'tile ' + d[0]); t.appendChild(el('b', '', String(d[1]))); t.appendChild(el('small', '', d[2])); r.appendChild(t); });
    $('#hoje-data').textContent = A.dataLonga(h) + ' · New York';
  }

  /* ---------- the list, grouped by day ---------- */
  function filtradas() {
    const h = hoje(), q = est.busca.trim().toLowerCase();
    return A.todos().filter(b => {
      if (q && b.name.toLowerCase().indexOf(q) < 0) return false;
      if (est.filtro === 'today') return b.date === h;
      if (est.filtro === 'tomorrow') return b.date === A.somaDias(h, 1);
      if (est.filtro === 'week') return b.date >= h && b.date <= A.somaDias(h, 6);
      return true;
    });
  }
  function linhaReserva(b) {
    const a = el('article', 'reserva st-' + b.status);
    a.dataset.id = b.id;
    a.tabIndex = -1;
    const hora = el('div', 'r-hora');
    hora.appendChild(el('b', '', A.hora(b.time)));
    hora.appendChild(el('small', '', 'Any barber'));
    const info = el('div', 'r-info');
    const nome = el('span', 'r-nome', b.name);
    info.appendChild(nome);
    if (b.sample) info.appendChild(el('span', 'tag', 'Sample'));
    info.appendChild(el('span', 'r-serv', b.serviceName));
    const cont = el('span', 'r-contato');
    if (b.phone) { const t = el('a', '', b.phone); t.href = 'tel:' + b.phone.replace(/[^\d+]/g, ''); cont.appendChild(t); }
    if (b.email) { const m = el('a', '', b.email); m.href = 'mailto:' + b.email; cont.appendChild(m); }
    info.appendChild(cont);
    info.appendChild(el('span', 'r-ref', `${b.id} · ${b.source === 'sample' ? 'sample booking' : 'booked on the website'}`));
    const st = el('div', 'r-st'); st.appendChild(el('span', 'status', ROTULO[b.status] || b.status));
    const ac = el('div', 'r-acoes');
    const bt = (cls, txt, acao, rotulo) => { const x = el('button', cls, txt); x.type = 'button'; x.dataset.acao = acao; x.setAttribute('aria-label', `${rotulo || txt}: ${b.name}, ${A.dataMedia(b.date)} at ${A.hora(b.time)}`); ac.appendChild(x); };
    if (b.status === 'pending') bt('a-confirmar', 'Confirm', 'confirmar');
    if (b.status !== 'cancelled') { bt('a-remarcar', 'Reschedule', 'remarcar'); bt('a-cancelar', 'Cancel', 'cancelar', 'Cancel booking'); }
    else bt('a-restaurar', 'Restore', 'restaurar', 'Restore booking');
    a.append(hora, info, st, ac);
    return a;
  }
  function pintaLista() {
    const lista = $('#lista');
    lista.textContent = '';
    const grupos = A.porDia(filtradas());
    if (!grupos.length) {
      const v = el('div', 'vazio');
      const vazioTotal = !A.todos().length;
      v.appendChild(el('b', '', vazioTotal ? 'No bookings in this browser yet.' : 'Nothing here for this filter.'));
      v.appendChild(el('span', '', vazioTotal ? 'Book a time on the site, or load the sample bookings above.' : est.busca ? 'Try another name, or show all days.' : 'Try “This week” or “All”.'));
      lista.appendChild(v);
      return;
    }
    grupos.forEach(g => {
      const sec = el('section', 'grupo');
      const cab = el('div', 'grupo-cab');
      const h = el('h2');
      const r = rotuloDia(g.date);
      if (r) h.appendChild(el('em', '', r));
      h.appendChild(doc.createTextNode(A.dataLonga(g.date)));
      const ativos = g.items.filter(b => b.status !== 'cancelled').length;
      cab.append(h, el('span', '', `${ativos} booked${g.items.length > ativos ? ` · ${g.items.length - ativos} cancelled` : ''}`));
      sec.appendChild(cab);
      g.items.forEach(b => sec.appendChild(linhaReserva(b)));
      lista.appendChild(sec);
    });
  }

  /* ---------- day view: the hours of the shop as a line ---------- */
  function pintaDia() {
    const s = est.dia;
    const r = rotuloDia(s);
    $('#dia-tit').textContent = (r && r !== 'Past' ? r + ', ' : '') + A.dataLonga(s);
    const doDia = A.ativos().filter(b => b.date === s);
    const hr = A.horario(s);
    $('#dia-conta').textContent = hr ? `${doDia.length} booked · open ${A.horaCurta(hr[0])} – ${A.horaCurta(hr[1])}` : 'Closed';
    const ol = $('#linha');
    ol.textContent = '';
    if (!hr) { const li = el('li', 'fechado-dia', 'The shop is closed on this day.'); ol.appendChild(li); return; }
    A.grade(s).forEach(t => {
      const li = el('li', 'slot' + (A.passou(s, t, 0) ? ' passado' : ''));
      li.appendChild(el('span', '', A.hora(t)));
      const c = el('div', 'slot-c');
      const aqui = doDia.filter(b => b.time === t);
      if (!aqui.length) c.appendChild(el('span', 'slot-livre', A.passou(s, t, 0) ? '·' : 'Free'));
      aqui.forEach(b => {
        const x = el('button', 'bloco st-' + b.status);
        x.type = 'button';
        x.dataset.ir = b.id;
        const n = el('span', '', b.name);
        x.append(n, el('small', '', `${b.serviceName} · ${ROTULO[b.status]}`));
        x.setAttribute('aria-label', `${b.name}, ${b.serviceName}, ${ROTULO[b.status]}. Show in the list`);
        c.appendChild(x);
      });
      li.appendChild(c);
      ol.appendChild(li);
    });
  }

  function tudo() { pintaResumo(); pintaLista(); pintaDia(); }

  /* ---------- filters, search, tabs ---------- */
  $('#filtros').addEventListener('click', e => {
    const b = e.target.closest('button');
    if (!b) return;
    est.filtro = b.dataset.f;
    $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
    if (est.filtro === 'today') est.dia = hoje();
    if (est.filtro === 'tomorrow') est.dia = A.somaDias(hoje(), 1);
    pintaLista(); pintaDia();
  });
  $('#busca').addEventListener('input', e => { est.busca = e.target.value; pintaLista(); });
  function vista(v) {
    est.vista = v;
    $('.colunas').dataset.vista = v;
    $('#tab-lista').setAttribute('aria-selected', String(v === 'lista'));
    $('#tab-dia').setAttribute('aria-selected', String(v === 'dia'));
  }
  $('#tab-lista').addEventListener('click', () => vista('lista'));
  $('#tab-dia').addEventListener('click', () => vista('dia'));
  vista('lista');
  $('#dia-ant').addEventListener('click', () => { est.dia = A.somaDias(est.dia, -1); pintaDia(); });
  $('#dia-prox').addEventListener('click', () => { est.dia = A.somaDias(est.dia, 1); pintaDia(); });

  // a block in the day view takes you to the booking in the list
  $('#linha').addEventListener('click', e => {
    const x = e.target.closest('.bloco');
    if (!x) return;
    const b = A.todos().find(r => r.id === x.dataset.ir);
    if (!b) return;
    const visivel = filtradas().some(r => r.id === b.id);
    if (!visivel) {
      est.filtro = 'all'; est.busca = ''; $('#busca').value = '';
      $$('#filtros button').forEach(y => y.setAttribute('aria-pressed', String(y.dataset.f === 'all')));
      pintaLista();
    }
    vista('lista');
    const linha = $(`.reserva[data-id="${b.id}"]`);
    if (linha) {
      linha.scrollIntoView({ behavior: 'smooth', block: 'center' });
      linha.classList.add('foco');
      linha.focus({ preventScroll: true });
      setTimeout(() => linha.classList.remove('foco'), 1800);
    }
  });

  /* ---------- confirm dialog (cancel, clear) ---------- */
  const dlgC = $('#dlg-confirma');
  function perguntar(titulo, texto, sim, nao) {
    return new Promise(r => {
      $('#conf-tit').textContent = titulo;
      $('#conf-txt').textContent = texto;
      $('#conf-sim').textContent = sim;
      $('#conf-nao').textContent = nao;
      dlgC.returnValue = '';
      const fim = () => { dlgC.removeEventListener('close', fim); r(dlgC.returnValue === 'sim'); };
      dlgC.addEventListener('close', fim);
      dlgC.showModal();
      $('#conf-nao').focus();
    });
  }

  /* ---------- actions on a booking ---------- */
  $('#lista').addEventListener('click', e => {
    const x = e.target.closest('button[data-acao]');
    if (!x) return;
    const id = x.closest('.reserva').dataset.id;
    const b = A.todos().find(r => r.id === id);
    if (!b) return;
    const quando = `${A.dataMedia(b.date)} at ${A.hora(b.time)}`;
    if (x.dataset.acao === 'confirmar') {
      A.mudar(id, { status: 'confirmed' }, 'Confirmed');
      tudo(); aviso(`Confirmed: ${b.name}, ${quando}`);
      focoNa(id, 'a-remarcar');
    } else if (x.dataset.acao === 'cancelar') {
      perguntar('Cancel this booking?', `${b.name} · ${b.serviceName} · ${quando}. The time becomes free again.`, 'Yes, cancel it', 'Keep it').then(sim => {
        if (!sim) { focoNa(id, 'a-cancelar'); return; }
        A.mudar(id, { status: 'cancelled' }, 'Cancelled');
        tudo(); aviso(`Cancelled: ${b.name}, ${quando}`);
        focoNa(id, 'a-restaurar');
      });
    } else if (x.dataset.acao === 'restaurar') {
      if (!A.livre(b.date, b.time, b.id)) { aviso('That time is taken now. Reschedule it instead.'); A.mudar(id, { status: 'pending' }, 'Restored without a time'); tudo(); abrirRemarcar(A.todos().find(r => r.id === id)); return; }
      A.mudar(id, { status: 'pending' }, 'Restored');
      tudo(); aviso(`Restored as pending: ${b.name}, ${quando}`);
      focoNa(id, 'a-confirmar');
    } else if (x.dataset.acao === 'remarcar') abrirRemarcar(b);
  });
  function focoNa(id, cls) {
    const linha = $(`.reserva[data-id="${id}"]`);
    if (!linha) return;
    const bt = $('.' + cls, linha) || $('button', linha);
    if (bt) bt.focus({ preventScroll: true });
  }

  /* ---------- reschedule: another free time ---------- */
  const dlgR = $('#dlg-remarcar');
  function abrirRemarcar(b) {
    est.remarcar = b;
    $('#rem-quem').textContent = `${b.name} · ${b.serviceName} · now ${A.dataMedia(b.date)} at ${A.hora(b.time)}`;
    $('#rem-erro').textContent = '';
    const dias = A.diasAbertos(D.daysAhead, b.id);
    est.remDia = dias.some(d => d.date === b.date) ? b.date : (dias[0] ? dias[0].date : null);
    est.remHora = null;
    pintaRemarcar();
    dlgR.showModal();
    const on = $('#rem-dias [aria-pressed="true"]');
    if (on) on.focus();
  }
  function pintaRemarcar() {
    const b = est.remarcar, dias = A.diasAbertos(D.daysAhead, b.id);
    const wd = $('#rem-dias'), wh = $('#rem-horas');
    wd.textContent = ''; wh.textContent = '';
    if (!dias.length) { wh.appendChild(el('p', '', 'No free times in the next days.')); return; }
    dias.forEach(d => {
      const x = el('button', 'dchip');
      x.type = 'button'; x.dataset.dia = d.date;
      x.setAttribute('aria-pressed', String(d.date === est.remDia));
      x.setAttribute('aria-label', A.dataLonga(d.date));
      x.append(doc.createTextNode(A.fData(d.date, { weekday: 'short' })), el('b', '', A.fData(d.date, { day: 'numeric' })), doc.createTextNode(A.fData(d.date, { month: 'short' })));
      wd.appendChild(x);
    });
    const livres = (dias.find(d => d.date === est.remDia) || dias[0]).free.filter(t => !(est.remDia === b.date && t === b.time));
    livres.forEach(t => {
      const x = el('button', 'chip', A.hora(t));
      x.type = 'button'; x.dataset.hora = t;
      x.setAttribute('aria-pressed', String(t === est.remHora));
      wh.appendChild(x);
    });
  }
  $('#rem-dias').addEventListener('click', e => { const x = e.target.closest('.dchip'); if (!x) return; est.remDia = x.dataset.dia; est.remHora = null; pintaRemarcar(); $(`#rem-dias [data-dia="${est.remDia}"]`).focus(); });
  $('#rem-horas').addEventListener('click', e => { const x = e.target.closest('.chip'); if (!x) return; est.remHora = x.dataset.hora; pintaRemarcar(); $(`#rem-horas [data-hora="${est.remHora}"]`).focus(); $('#rem-erro').textContent = ''; });
  $('#rem-salvar').addEventListener('click', () => {
    const b = est.remarcar;
    if (!est.remHora) { $('#rem-erro').textContent = 'Pick a free time first.'; return; }
    if (!A.livre(est.remDia, est.remHora, b.id) || A.passou(est.remDia, est.remHora)) { $('#rem-erro').textContent = 'That time was just taken. Pick another.'; pintaRemarcar(); return; }
    const antes = `${A.dataMedia(b.date)} at ${A.hora(b.time)}`;
    A.mudar(b.id, { date: est.remDia, time: est.remHora }, `Moved from ${antes}`);
    dlgR.close();
    est.dia = est.remDia;
    tudo();
    aviso(`Moved: ${b.name}, now ${A.dataMedia(est.remDia)} at ${A.hora(est.remHora)}`);
    focoNa(b.id, 'a-remarcar');
  });
  dlgR.addEventListener('close', () => { if (est.remarcar) { const id = est.remarcar.id; est.remarcar = null; focoNa(id, 'a-remarcar'); } });

  /* ---------- demo data ---------- */
  const NOMES = ['Sample client 01', 'Sample client 02', 'Sample client 03', 'Sample client 04', 'Sample client 05', 'Sample client 06', 'Sample client 07', 'Sample client 08', 'Sample client 09', 'Sample client 10'];
  $('#exemplos').addEventListener('click', () => {
    const fora = A.todos().filter(b => !b.sample);          // keep what was booked on the site
    A.gravar(fora);
    const status = ['pending', 'confirmed', 'pending', 'confirmed', 'cancelled', 'pending', 'confirmed', 'pending', 'confirmed', 'pending'];
    const novos = [];
    let s = hoje(), k = 0;
    for (let d = 0; d < 6 && k < NOMES.length; d++, s = A.somaDias(s, 1)) {
      // today the samples may sit on times already gone (fictitious visits that happened), so the day never opens empty
      const base = d === 0 ? A.grade(s).filter(t => A.livre(s, t)) : A.horasLivres(s);
      const livres = base.filter(t => !novos.some(n => n.date === s && n.time === t));
      const quantos = d === 0 ? 3 : 2;
      for (let j = 0; j < quantos && livres.length && k < NOMES.length; j++) {
        const t = livres.splice(Math.floor(livres.length * (j + 0.5) / (quantos + 0.5)), 1)[0];
        const sv = D.services[(k * 5 + 1) % D.services.length];
        novos.push({
          id: A.codigo(), service: sv.id, serviceName: sv.name, date: s, time: t,
          name: NOMES[k], phone: `(212) 555-01${dois(k + 10)}`, email: `sample.client.${dois(k + 1)}@example.com`,
          status: A.passou(s, t, 0) ? 'confirmed' : status[k], createdAt: new Date().toISOString(), source: 'sample', sample: true, history: []
        });
        k++;
      }
    }
    A.gravar(A.todos().concat(novos));
    est.filtro = 'week'; est.dia = hoje();
    $$('#filtros button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.f === 'week')));
    tudo();
    aviso(`${novos.length} sample bookings loaded (fictitious, this browser only)`);
  });
  $('#limpar').addEventListener('click', () => {
    const n = A.todos().length;
    perguntar('Clear the demo data?', `This removes all ${n} booking${n === 1 ? '' : 's'} saved in this browser, the samples and any made on the site.`, 'Yes, clear it', 'Keep them').then(sim => {
      if (!sim) { $('#limpar').focus(); return; }
      A.limpar();
      tudo();
      aviso('Demo data cleared');
      $('#limpar').focus();
    });
  });

  /* another tab (the site) booked or changed something: redraw */
  A.aoMudar(() => { if (!$('#painel').hidden) tudo(); });
  setInterval(() => { if (!$('#painel').hidden) { pintaResumo(); pintaDia(); } }, 60000);
})();
