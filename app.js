{
const $ = i => document.getElementById(i);
const TEAMS = {
  A: ['Mičigenský zamascenci', 'Divoké smeče', 'Bonpari', 'Starci', 'Dream team'],
  B: ['Nebezpeční sninčania', 'Ťahana nahra', 'Šišu šišu', 'Mačiatka', 'Čarodejníci']
};
const ORDER = ['12', '34', '15', '23', '45', '13', '25', '14', '35', '24'];
const START = 750; // 12:30 v minútach
const PLAN = [['12:00', 'Privítanie a pravidlá'], ['12:30', 'Prvé zápasy v skupinách'], ['16:45', 'Semifinále'], ['17:20', 'Zápasy o 7. a 9. miesto'], ['17:55', 'Zápasy o 5. a 3. miesto'], ['18:30', 'Finále'], ['19:05', 'Vyhlásenie'], ['19:30', 'Záver turnaja'], ['20:00', 'Všetci preč z haly']];
// id, názov, tím 1, tím 2, minúty od začiatku, ihrisko
const PLAYOFF = [['S1', 'Semifinále 1', '1A', '2B', 255, 1], ['S2', 'Semifinále 2', '1B', '2A', 255, 2], ['M7', 'O 7. miesto', '4A', '4B', 290, 1], ['M9', 'O 9. miesto', '5A', '5B', 290, 2], ['M5', 'O 5. miesto', '3A', '3B', 325, 1], ['M3', 'O 3. miesto', 'LS1', 'LS2', 325, 2], ['F', 'Finále', 'WS1', 'WS2', 360, 1]];
const GROUP = ['A', 'B'].flatMap(g => ORDER.map((o, i) => ({ id: g + (i + 1), g, a: TEAMS[g][o[0] - 1], b: TEAMS[g][o[1] - 1], off: i * 25, court: g === 'A' ? 1 : 2 })));
const hm = m => `${Math.floor(m / 60)}:${String(m % 60).padStart(2, '0')}`;
const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e };

// Riadok: ID | čas | zápas | 15:10 15:12
const parse = txt => Object.fromEntries(txt.split('\n').filter(l => l.includes('|') && !l.startsWith('#')).map(l => { const c = l.split('|').map(x => x.trim()); return [c[0], c.at(-1)] }));
const score = (m, raw = '') => {
  const sets = [...raw.matchAll(/(\d+)\s*:\s*(\d+)/g)].map(x => [+x[1], +x[2]]);
  let a = 0, b = 0, d = 0, ok = true;
  sets.forEach(([x, y], k) => {
    const lim = m.g ? [15] : k === 2 ? (m.id === 'M7' ? [10, 15] : [10]) : ['M5', 'M3', 'F'].includes(m.id) ? [15, 20] : [15];
    if (!lim.includes(Math.max(x, y)) || x === y || (!m.g && (a === 2 || b === 2))) ok = false;
    x > y ? a++ : b++; d += x - y;
  });
  return { sets, a, b, d, end: ok && (m.g ? sets.length === 2 : a === 2 || b === 2) };
};
const table = (g, res) => {
  const t = TEAMS[g].map(n => ({ n, z: 0, p: 0, d: 0, sw: 0, sl: 0, f: 0, g: 0 })), by = Object.fromEntries(t.map(x => [x.n, x])), h = {};
  let done = 0;
  GROUP.filter(m => m.g === g).forEach(m => {
    const s = score(m, res[m.id]); if (!s.end) return;
    const A = by[m.a], B = by[m.b]; done++; A.z++; B.z++; A.p += s.a; B.p += s.b; A.d += s.d; B.d -= s.d;
    A.sw += s.a; A.sl += s.b; B.sw += s.b; B.sl += s.a;
    s.sets.forEach(([x, y]) => { A.f += x; A.g += y; B.f += y; B.g += x });
    h[m.a + '|' + m.b] = s.a - s.b; h[m.b + '|' + m.a] = s.b - s.a;
  });
  const same = x => t.filter(y => y.p === x.p).length;
  t.sort((x, y) => y.p - x.p || (same(x) === 2 && (h[y.n + '|' + x.n] || 0) - (h[x.n + '|' + y.n] || 0)) || y.d - x.d);
  let tie = done === 10 && t.some((x, i) => i && x.p === t[i - 1].p && x.d === t[i - 1].d && !(same(x) === 2 && h[x.n + '|' + t[i - 1].n]));
  // Poradie po žrebe: "PA | | | Tím, Tím, Tím, Tím, Tím"
  const manual = (res['P' + g] || '').split(',').map(x => x.trim());
  if (manual.length === 5 && manual.every(n => by[n]) && new Set(manual).size === 5) { t.sort((x, y) => manual.indexOf(x.n) - manual.indexOf(y.n)); tie = false }
  return { t, tie, full: done === 10 && !tie };
};
const row = (m, name, a, b, s, mine) => {
  const li = el('li', mine && (a === mine || b === mine) ? 'me' : '', el('time', '', hm(START + m.off)),
    el('div', '', ...(name ? [el('small', '', `${name}, ihrisko ${m.court}`)] : []), el('b', '', `${a} – ${b}`)));
  if (s.sets.length) li.append(el('div', 'sc', s.end ? `${s.a}:${s.b}` : 'hrá sa', el('small', '', s.sets.map(x => x.join(':')).join(', '))));
  return li;
};
let res = {};
const draw = () => {
  const mine = $('team').value, tb = { A: table('A', res), B: table('B', res) };
  $('tables').replaceChildren(...['A', 'B'].map(g => el('div', '', el('h3', '', `Skupina ${g}`),
    el('table', '', el('thead', '', el('tr', '', ...['Tím', 'Z', 'Sety', 'Lopty', '+/−', 'Body'].map(x => el('th', '', x)))),
      el('tbody', '', ...tb[g].t.map((x, i) => el('tr', x.n === mine ? 'me' : '', ...[`${i + 1}. ${x.n}`, x.z, `${x.sw}:${x.sl}`, `${x.f}:${x.g}`, (x.d > 0 ? '+' : '') + x.d, x.p].map(v => el('td', '', String(v))))))),
    ...(tb[g].tie ? [el('p', 'note', 'Rovnaký výsledok, o poradí rozhodne žreb.')] : []))));
  const ready = tb.A.full && tb.B.full, out = {};
  const who = k => /^\d/.test(k) ? (ready ? tb[k[1]].t[k[0] - 1].n : `${k[0]}.${k[1]}`) : out[k] || `${k[0] === 'W' ? 'Víťaz' : 'Porazený'} semifinále ${k[2]}`;
  const po = PLAYOFF.map(([id, name, x, y, off, court]) => {
    const m = { id, off, court }, a = who(x), b = who(y), s = score(m, res[id]);
    if (s.end) { out['W' + id] = s.a > s.b ? a : b; out['L' + id] = s.a > s.b ? b : a }
    return row(m, name, a, b, s, mine);
  });
  const wait = { F: 'rozhodne finále', M3: 'rozhodne zápas o 3. miesto' };
  $('rank').replaceChildren(...['F', 'M3', 'M5', 'M7', 'M9'].flatMap(id => ['W' + id, 'L' + id]).map((k, i) =>
    el('li', !out[k] ? 'wait' : out[k] === mine ? 'me' : '', el('span', '', `${i + 1}.`), out[k] || wait[k.slice(1)] || 'ešte sa hrá')));
  $('games').replaceChildren(el('div', 'cols', ...['A', 'B'].map((g, i) => el('div', '', el('h3', '', `Skupina ${g}, ihrisko ${i + 1}`),
    el('ul', '', ...GROUP.filter(m => m.g === g).map(m => row(m, '', m.a, m.b, score(m, res[m.id]), mine)))))), el('h3', 'po', 'Play-off'), el('ul', '', ...po));
};
Object.values(TEAMS).flat().forEach(t => $('team').append(el('option', '', t)));
try { $('team').value = localStorage.getItem('team') || '' } catch {}
$('team').onchange = () => { try { localStorage.setItem('team', $('team').value) } catch {} draw() };
$('plan').append(...PLAN.map(([t, n]) => el('li', '', el('time', 'big', t), el('span', '', n))));
const load = async () => {
  try {
    const r = await fetch('vysledky.txt?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0;
    res = parse(await r.text()); draw();
    $('state').textContent = 'Výsledky dopĺňame po zápasoch. Stránka sa obnovuje sama.';
  } catch { $('state').textContent = 'Výsledky sa teraz nedajú načítať, skúsime to znova o minútu.' }
};
// GitHub Pages drží stránku v cache 10 minút. Pri novej verzii ju načítame cez novú adresu.
// Po zmene stránky zvýš číslo v index.html na oboch miestach (meta version aj app.js?v=).
const VERSION = document.querySelector('meta[name=version]').content;
const update = async () => {
  try {
    const r = await fetch('index.html?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) return;
    const v = new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('meta[name=version]')?.content;
    const u = new URL(location.href);
    if (!v || v === VERSION || u.searchParams.get('v') === v) return;
    u.searchParams.set('v', v); location.replace(u);
  } catch {}
};
const refresh = () => { if (!document.hidden) { load(); update() } };
draw(); refresh(); setInterval(refresh, 60000);
document.addEventListener('visibilitychange', refresh);
window.addEventListener('pageshow', e => e.persisted && refresh());
}
