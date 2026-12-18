/* York Barber Shop · bookings in this browser (preview)
   Shared by the booking form on the site and by the staff area (admin/).
   Every day and time is New York wall-clock time; dates are 'YYYY-MM-DD', times 'HH:MM'.
   In the preview, bookings live only in this browser (localStorage). Nothing goes to a server. */
(function () {
  'use strict';
  const D = window.YORK;
  const TZ = D.timeZone;
  const dois = n => String(n).padStart(2, '0');

  /* ---------- New York clock ---------- */
  const fmtAgora = new Intl.DateTimeFormat('en-US', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  });
  function agora() {
    const p = {};
    fmtAgora.formatToParts(new Date()).forEach(x => { p[x.type] = x.value; });
    const h = +p.hour % 24;
    return { date: `${p.year}-${p.month}-${p.day}`, minutes: h * 60 + (+p.minute) };
  }
  const partes = s => s.split('-').map(Number);
  const utc = s => { const [y, m, d] = partes(s); return new Date(Date.UTC(y, m - 1, d)); };
  const iso = dt => `${dt.getUTCFullYear()}-${dois(dt.getUTCMonth() + 1)}-${dois(dt.getUTCDate())}`;
  const somaDias = (s, n) => { const dt = utc(s); dt.setUTCDate(dt.getUTCDate() + n); return iso(dt); };
  const diaSemana = s => utc(s).getUTCDay();
  const min = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const hhmm = m => `${dois(Math.floor(m / 60))}:${dois(m % 60)}`;

  /* ---------- formats (US) ---------- */
  const fData = (s, o) => new Intl.DateTimeFormat('en-US', Object.assign({ timeZone: 'UTC' }, o)).format(utc(s));
  const dataLonga = s => fData(s, { weekday: 'long', month: 'long', day: 'numeric' });
  const dataMedia = s => fData(s, { weekday: 'short', month: 'short', day: 'numeric' });
  function hora(t) {
    const m = min(t), h = Math.floor(m / 60), mm = m % 60;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}:${dois(mm)} ${h < 12 ? 'AM' : 'PM'}`;
  }
  function horaCurta(t) {      // 8 AM, 7 PM, 6:30 PM
    const m = min(t), h = Math.floor(m / 60), mm = m % 60;
    const h12 = h % 12 === 0 ? 12 : h % 12;
    return `${h12}${mm ? ':' + dois(mm) : ''} ${h < 12 ? 'AM' : 'PM'}`;
  }

  /* ---------- opening hours and the time grid ---------- */
  function horario(s) {
    if ((D.closed || []).indexOf(s) >= 0) return null;
    return D.hours[diaSemana(s)] || null;
  }
  function grade(s) {            // every slot start of an open day
    const h = horario(s);
    if (!h) return [];
    const out = [];
    for (let m = min(h[0]); m + D.slotMinutes <= min(h[1]); m += D.slotMinutes) out.push(hhmm(m));
    return out;
  }
  function passou(s, t, folga) {
    const n = agora();
    if (s < n.date) return true;
    if (s > n.date) return false;
    return min(t) < n.minutes + (folga === undefined ? D.leadMinutes : folga);
  }

  /* ---------- the store ---------- */
  let cache = null;
  function ler() {
    try {
      const raw = localStorage.getItem(D.storageKey);
      const v = raw ? JSON.parse(raw) : null;
      cache = v && Array.isArray(v.bookings) ? v.bookings : [];
    } catch (e) { cache = cache || []; }
    return cache;
  }
  function gravar(lista) {
    cache = lista;
    try { localStorage.setItem(D.storageKey, JSON.stringify({ v: 1, bookings: lista })); return true; }
    catch (e) { return false; }   // private window or storage blocked: works for this visit only
  }
  const todos = () => (cache || ler()).slice();
  const ativos = () => todos().filter(b => b.status !== 'cancelled');
  function ocupados(s, t, excetoId) {
    return ativos().filter(b => b.date === s && b.time === t && b.id !== excetoId).length;
  }
  const livre = (s, t, excetoId) => ocupados(s, t, excetoId) < D.chairsPerSlot;
  function horasLivres(s, excetoId) {
    return grade(s).filter(t => !passou(s, t) && livre(s, t, excetoId));
  }
  function diasAbertos(n, excetoId) {   // the next n days with at least one free time
    const out = [];
    let s = agora().date;
    for (let i = 0; i < 60 && out.length < n; i++, s = somaDias(s, 1)) {
      const livres = horasLivres(s, excetoId);
      if (livres.length) out.push({ date: s, free: livres });
    }
    return out;
  }
  function codigo() {
    const abc = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let c = '';
    const r = (window.crypto && crypto.getRandomValues) ? crypto.getRandomValues(new Uint32Array(5)) : [1, 2, 3, 4, 5].map(() => Math.random() * 1e9);
    for (let i = 0; i < 5; i++) c += abc[Math.floor(r[i]) % abc.length];
    return 'YB-' + c;
  }
  function criar(dados) {
    const lista = ler();
    if (!livre(dados.date, dados.time)) return { erro: 'taken' };
    const b = Object.assign({
      id: codigo(), status: 'pending', createdAt: new Date().toISOString(), source: 'website', sample: false, history: []
    }, dados);
    lista.push(b);
    return gravar(lista) ? { booking: b } : { booking: b, memoria: true };
  }
  function mudar(id, patch, nota) {
    const lista = ler();
    const b = lista.find(x => x.id === id);
    if (!b) return null;
    Object.assign(b, patch);
    b.history = (b.history || []).concat([{ at: new Date().toISOString(), note: nota || '' }]);
    gravar(lista);
    return b;
  }
  function limpar() { gravar([]); }
  function porDia(lista) {
    const g = {};
    lista.forEach(b => { (g[b.date] = g[b.date] || []).push(b); });
    Object.keys(g).forEach(k => g[k].sort((a, b) => a.time < b.time ? -1 : 1));
    return Object.keys(g).sort().map(k => ({ date: k, items: g[k] }));
  }
  function aoMudar(fn) {
    window.addEventListener('storage', e => { if (e.key === D.storageKey || e.key === null) { ler(); fn(); } });
  }

  /* ---------- open now? ---------- */
  function situacao() {
    const n = agora(), h = horario(n.date);
    if (h && n.minutes >= min(h[0]) && n.minutes < min(h[1])) return { open: true, until: h[1] };
    // next opening
    let s = n.date;
    for (let i = 0; i < 8; i++) {
      const hh = horario(s);
      if (hh && (s > n.date || n.minutes < min(hh[0]))) return { open: false, date: s, from: hh[0], today: s === n.date, tomorrow: s === somaDias(n.date, 1) };
      s = somaDias(s, 1);
    }
    return { open: false };
  }

  window.YORK_AGENDA = {
    agora, somaDias, diaSemana, min, hhmm, dataLonga, dataMedia, fData, hora, horaCurta,
    horario, grade, passou, ler, todos, ativos, ocupados, livre, horasLivres, diasAbertos,
    criar, mudar, limpar, porDia, aoMudar, gravar, codigo, situacao
  };
})();
