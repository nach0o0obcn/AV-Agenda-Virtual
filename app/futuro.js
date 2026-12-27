'use strict';
// El aspecto futurista: Volta como cabina de mando. Mismos datos, otros gráficos. Se activa con los temas Órbita y Cristal.
const FUT = ['orbita', 'cristal'], fut = () => FUT.includes(S.skin), escena = (bg, s) => svgArt(`<path fill="url(#${bg})" d="M0 0h320v180H0z"/>${s}`);
const LUZ = 'fill="none" stroke="#ffe9d6" stroke-linecap="round" stroke-linejoin="round"';
const ART2 = {
  playa: escena('fBrasa', '<circle cx="206" cy="92" r="52" fill="url(#fSol)"/><path fill="#2a1712" d="M0 104h320v76H0z"/><g fill="#ffb27a"><path d="M158 108h96v5h-96z"/><path d="M168 121h76v4h-76z" opacity=".75"/><path d="M180 134h52v4h-52z" opacity=".55"/><path d="M190 148h32v3h-32z" opacity=".35"/></g><path fill="#4a271d" d="M0 104c30-34 62-40 96-14 14 10 22 14 34 14z"/>'),
  boda: escena('fArena', '<g fill="none" stroke-width="11"><circle cx="138" cy="94" r="46" stroke="url(#fSol)"/><circle cx="188" cy="94" r="46" stroke="#fff3e6"/><path d="M168 59a46 46 0 0 1 16 30" stroke="url(#fSol)"/></g><path fill="#fff" d="m188 30 11 11-11 15-11-15z"/>'),
  gym: escena('fBrasa', '<g fill="url(#fSol)"><rect x="78" y="44" width="24" height="92" rx="12"/><rect x="218" y="44" width="24" height="92" rx="12"/></g><g fill="#fff0e0"><rect x="52" y="62" width="18" height="56" rx="9"/><rect x="250" y="62" width="18" height="56" rx="9"/><rect x="110" y="84" width="100" height="12" rx="6"/></g>'),
  ventas: escena('fCobre', '<g fill="#fff0e0"><rect x="66" y="112" width="30" height="68" rx="8" opacity=".35"/><rect x="108" y="92" width="30" height="88" rx="8" opacity=".5"/><rect x="150" y="98" width="30" height="82" rx="8" opacity=".6"/><rect x="192" y="66" width="30" height="114" rx="8" opacity=".78"/><rect x="234" y="40" width="30" height="140" rx="8" fill="url(#fSol)"/></g>'),
  ahorro: escena('fArena', '<g stroke="#4a271d" stroke-width="2"><g fill="url(#fSol)"><path d="M108 128v16c0 26 104 26 104 0v-16z"/><path d="M108 104v16c0 26 104 26 104 0v-16z"/><path d="M108 80v16c0 26 104 26 104 0V80z"/></g><ellipse cx="160" cy="76" rx="52" ry="20" fill="#ffe3bd"/></g><ellipse cx="160" cy="76" rx="32" ry="11" fill="none" stroke="#b9683f" stroke-width="3"/>'),
  europa: escena('fNoche', `<circle cx="160" cy="98" r="62" fill="#4a271d"/><g ${LUZ} stroke-width="1.6" opacity=".7"><circle cx="160" cy="98" r="62"/><ellipse cx="160" cy="98" rx="28" ry="62"/><path d="M98 98h124M107 68h106M107 128h106"/></g><path d="M118 116C130 30 210 30 212 82" fill="none" stroke="url(#fSol)" stroke-width="5" stroke-linecap="round"/><g fill="#fff"><circle cx="118" cy="116" r="7"/><circle cx="212" cy="82" r="7"/></g>`),
  casa: escena('fNoche', '<path fill="#6d3a28" d="M70 96 160 34l90 62v84H70z"/><path fill="#8f4c33" d="M160 34l90 62v84h-90z"/><path fill="url(#fSol)" d="M104 108h36v36h-36z"/><path fill="#ffe3bd" d="M188 108h34v72h-34z"/>'),
  aprender: escena('fCobre', `<path fill="#fff0e0" d="M160 62c-26-18-58-20-90-12v82c32-8 64-6 90 12z"/><path fill="#ffd2a4" d="M160 62c26-18 58-20 90-12v82c-32-8-64-6-90 12z"/><g fill="none" stroke="#8f4c33" stroke-width="3" stroke-linecap="round"><path d="M88 74c18-3 36-1 52 6M88 94c18-3 36-1 52 6M180 80c16-7 34-9 52-6M180 100c16-7 34-9 52-6"/></g>`),
  amigos: escena('fArena', '<circle cx="118" cy="98" r="44" fill="#8f4c33"/><circle cx="202" cy="98" r="44" fill="#fff0e0"/><circle cx="160" cy="76" r="44" fill="url(#fSol)" opacity=".92"/>')
};
const ROBOT2 = `<svg viewBox="0 0 160 170" aria-hidden="true"><ellipse class="shade" cx="80" cy="162" rx="30" ry="4" fill="#0004"/><g class="fly"><path d="M14 92a66 15 0 0 1 132 0" fill="none" stroke="var(--ac2)" stroke-width="2.5" opacity=".55"/><g class="jets"><path d="M66 132q14 26 28 0z" fill="url(#fSol)"/></g><circle cx="80" cy="80" r="54" fill="url(#fCasco)"/><path d="M30 101a54 54 0 0 0 100 0q-50 20-100 0z" fill="#0000001c"/><rect x="38" y="52" width="84" height="44" rx="22" fill="#1b1210"/><path d="M50 60q12-5 30-5" stroke="#ffffff59" stroke-width="3" fill="none" stroke-linecap="round"/><g class="eyes" fill="none" stroke="#ffc48f" stroke-width="6" stroke-linecap="round"><path d="M55 78q6-9 12 0M93 78q6-9 12 0"/></g><circle cx="80" cy="117" r="5" fill="url(#fSol)"/><path d="M14 92a66 15 0 0 0 132 0" fill="none" stroke="var(--ac2)" stroke-width="3.5"/><g class="wave"><circle cx="124" cy="103" r="7" fill="#fff3e6" stroke="var(--ac2)" stroke-width="3"/></g></g></svg>`;
const robot = () => fut() ? ROBOT2 : ROBOT, lamina = a => ((fut() && ART2[a]) || (ART[a] || ART.playa)[1]);
const punto = (g, r) => { const a = (g - 90) * Math.PI / 180; return [32 + r * Math.cos(a), 32 + r * Math.sin(a)].map(n => n.toFixed(1)).join(' '); };
const aro = (p, t = '') => `<svg class="aro" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26"/><circle class="v" cx="32" cy="32" r="26" pathLength="100" stroke-dasharray="${Math.round(Math.min(1, p) * 100)} 100"/>${t ? `<text x="32" y="33">${t}</text>` : ''}</svg>`;
// Esfera del día: 24 horas, lo que ya ha pasado y un punto por cada tarea o cita con hora.
function drawDial() {
  if (!fut()) { $('dial').innerHTML = ''; return; }
  const n = new Date(), g = (n.getHours() * 60 + n.getMinutes()) / 4, l = [...on(now).map(t => [t.h, CATS[t.c][1]]), ...evOn(now).map(e => [e.h, evColor(e)])].filter(x => x[0]);
  $('dial').innerHTML = `<svg viewBox="0 0 64 64" role="img" aria-label="Tu día en 24 horas, con ${l.length} ${l.length === 1 ? 'hora marcada' : 'horas marcadas'}">${Array.from({ length: 24 }, (_, i) => `<path class="tk${i % 6 ? '' : ' m'}" d="M${punto(i * 15, 30)}L${punto(i * 15, i % 6 ? 28 : 26)}"/>`).join('')}<circle class="ds" cx="32" cy="32" r="20"/><circle class="dv" cx="32" cy="32" r="20" pathLength="360" stroke-dasharray="${g} 360" transform="rotate(-90 32 32)"/>${l.map(([h, c]) => { const [x, y] = punto((+h.slice(0, 2) * 60 + +h.slice(3)) / 4, 20).split(' '); return `<circle cx="${x}" cy="${y}" r="3.4" style="fill:${c}" class="dp"/>`; }).join('')}<path class="dn" d="M32 32L${punto(g, 14)}"/></svg>`;
}
// Carga de los próximos siete días: una columna por día, que lleva a ese día.
function drawCarga(n) {
  const c = Array(7).fill(0); for (const x of n) c[x[4]]++; const m = Math.max(4, ...c);
  $('carga').innerHTML = fut() ? c.map((v, i) => { const d = date(now); d.setDate(d.getDate() + i); return `<button data-d="${key(d)}" aria-label="${fmt(d, LONG)}: ${v} ${v === 1 ? 'pendiente' : 'pendientes'}"><b>${v || ''}</b><span><i style="height:${v / m * 100}%"></i></span>${'DLMXJVS'[d.getDay()]}</button>`; }).join('') : '';
}
let vestido = null;
function vestir() { // al cambiar entre los temas de siempre y los futuristas hay que redibujar los gráficos
  document.documentElement.toggleAttribute('data-fut', fut()); if (vestido === fut()) return; const antes = vestido; vestido = fut(); $('robot').innerHTML = robot();
  if (antes !== null) { drawBoard(); drawGoals(); drawCal(); drawDay(); const w = document.querySelector('#onb .who svg'); if (w) w.outerHTML = robot(); }
}
