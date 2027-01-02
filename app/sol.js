// Don Sol, personaje original de AV. Brazos y piernas articulados alrededor de cada junta.
const donSol = `<svg class="donSol" viewBox="0 0 108 126" aria-hidden="true" fill="#36213b">
<ellipse cx="54" cy="118" rx="35" ry="5" opacity=".29"/>
<g class="leg l"><path d="M37 89h15v23H38Z" fill="#263e50"/><path d="M37 109h14q10 2 7 9H36Z"/></g>
<g class="leg r"><path d="M55 89h15v23H56Z" fill="#284f59"/><path d="M56 109h14q11 2 8 9H55Z"/></g>
<g class="bodySol">
<path d="M25 42Q17 61 24 74L16 78Q27 89 47 81L81 72L84 41" fill="#514456"/>
<path d="M20 85Q16 88 22 96Q32 101 34 85" fill="#c2774a"/>
<path d="M39 59L26 68L12 87L29 90L26 99Q54 106 79 98L76 88L92 82L74 61Z" fill="#13615d" stroke="#382d39" stroke-width="2"/>
<path d="M21 77L52 92L83 74M28 92L52 100L77 92" fill="none" stroke="#ffb143" stroke-width="4"/>
<path d="M25 71L52 86L80 70" fill="none" stroke="#eb5a43" stroke-width="6"/>
<path d="M42 84L52 76L62 84L52 94Z" fill="#fff2b0"/><path d="M46 84L52 79L58 84L52 90Z" fill="#e36647"/>
<ellipse cx="55" cy="49" rx="31" ry="26" fill="#ac593c"/><ellipse cx="58" cy="46" rx="26" ry="23" fill="#df9058"/>
<path d="M26 48Q24 29 40 31L36 51L33 58Q31 75 54 80Q82 76 82 54L78 62Q61 83 36 57L36 46" fill="#ebe1c7"/>
<g class="eyesSol"><ellipse cx="46" cy="49" rx="3" ry="4"/><ellipse cx="71" cy="49" rx="3" ry="4"/></g>
<path d="M39 43Q46 39 51 43M66 43Q72 39 77 43" fill="none" stroke="#fff1d2" stroke-width="4" stroke-linecap="round"/>
<path d="M54 62Q61 73 68 61" fill="none" stroke="#753f38" stroke-width="3" stroke-linecap="round"/>
<path d="M60 57Q45 52 38 62Q48 67 60 60Q69 68 78 61Q72 53 60 57" fill="#fff2cf"/>
<ellipse cx="60" cy="55" rx="6" ry="4" fill="#ba5941"/>
<path d="M10 24Q52 36 97 23Q103 22 98 31Q68 46 15 34Q4 29 10 24" fill="#e3a34c" stroke="#713e2e" stroke-width="2"/>
<path d="M27 29L34 11Q36 4 46 7L55 10L64 6Q74 5 76 14L82 29Q56 37 27 29" fill="#ffcf70" stroke="#753e31" stroke-width="2"/>
<path d="M31 21Q54 28 78 20L81 28Q54 36 28 28Z" fill="#c74936"/><path d="M45 25L54 21L63 26L54 32Z" fill="#137871"/>
<g class="armSol"><path d="M89 54L87 115" stroke="#703f32" stroke-width="5" stroke-linecap="round"/>
<path d="M89 34L92 45L100 49L92 53L89 63L86 53L78 49L86 45Z" fill="#fffac6" stroke="#faae2e" stroke-width="2"/>
<rect x="80" y="75" width="15" height="13" rx="6" fill="#df9058"/></g>
</g></svg>`;
const solScene = `<span class="skySol" aria-hidden="true"><svg viewBox="0 0 420 125" preserveAspectRatio="none">
<path fill="#915b65" d="M0 64L45 80L116 45L142 52L193 33L258 75L317 54L358 57L420 35V125H0Z"/>
<path fill="#ab5351" d="M0 74L126 56L170 88L211 71L293 92L345 66L420 86V125H0Z"/>
<path fill="#692e45" d="M0 70Q86 118 201 95T420 67V125H0Z"/>
<path fill="#492943" d="M0 99Q196 118 420 94V125H0Z"/>
<path fill="none" stroke="#203c45" stroke-width="9" stroke-linecap="round" d="M34 106V42M34 78Q12 78 15 58M34 66Q53 68 52 49M382 99V61M382 82Q367 81 368 70"/>
<path fill="#162e39" d="M0 125V95L40 112L36 89L56 110L81 91L69 114L139 125ZM420 125V82L394 110L385 96L389 112L351 101L366 114L322 125Z"/>
</svg><i class="sunSol"></i><span class="starsSol">✦　 ·　 ✧　　 ·　　 ✦　　　 ✧</span>
<span class="walkerSol"><span>${donSol}</span></span></span>`;

ART.crear=[tr('Pintura'),svgArt('<rect width="320" height="180" fill="#f3c3a9"/><path d="M66 159L113 24H211L254 159" stroke="#996046" stroke-width="12" fill="none"/><rect x="88" y="33" width="146" height="103" rx="4" fill="#ffefdb"/><circle cx="181" cy="68" r="20" fill="#ffc15d"/><path fill="#cd6748" d="M92 106L127 58L182 126H92"/><path fill="#367872" d="M110 128L162 82L183 98L201 76L230 111V128Z"/><path d="M213 150L243 70" stroke="#463047" stroke-width="9"/><path d="M238 82Q222 62 258 45Q255 80 246 86Z" fill="#167372"/>')];
FBASE.crear='art studio painting';

// El mapa y el diario son locales. No se entrega el texto de reflexión a Volta.
const solZones = [
  [tr('Abundancia'),'ahorro','✧',tr('¿Qué te permitiría hacer ese ahorro?'),tr('Anota una cantidad posible')],
  [tr('Visibilidad'),'crecer','☀',tr('¿Quién descubrirá tu trabajo?'),tr('Elige a quién enseñar un avance')],
  [tr('Amor'),'celebrar','♡',tr('¿Qué momento quieres compartir con alguien?'),tr('Piensa en una invitación concreta')],
  [tr('Raíces'),'familia','⌂',tr('¿Qué tradición o espacio quieres cuidar?'),tr('Elige un momento para reconectar')],
  [tr('Bienestar'),'salud','◎',tr('¿Cómo se siente un buen día para ti?'),tr('Prepara lo que necesitas para empezar')],
  [tr('Creación'),'crear','✷',tr('¿Qué te encantaría hacer con tus manos?'),tr('Dibuja o escribe el primer boceto')],
  [tr('Aprender'),'aprender','✎',tr('¿Qué podrás hacer que hoy aún no sabes hacer?'),tr('Busca un ejercicio de iniciación')],
  [tr('Vocación'),'negocio','◇',tr('¿Cómo sería una jornada que te ilusiona?'),tr('Escribe una prioridad de trabajo')],
  [tr('Viajes'),'viajes','✈',tr('¿Qué ves al llegar a ese lugar?'),tr('Compara dos fechas posibles')]
];
const solArea = {ahorro:0,crecer:1,celebrar:2,familia:3,casa:3,salud:4,crear:5,aprender:6,negocio:7,viajes:8};
const solZone = g => Number.isInteger(g.zone) && solZones[g.zone] ? g.zone :
  ({ahorro:0,europa:1,boda:2,amigos:3,casa:3,gym:4,aprender:6,ventas:7,playa:8}[g.a] ?? 5);
const solSelect = z => solZones.map(([name],i)=>tr`<option value="${i}" ${i===z?'selected':''}>${name}</option>`).join('');
const solSign = c => c?.planetas?.[0];
function solPrompt(id) {
  const z = solArea[id], sun = solSign(birth.carta);
  const intro = sun ? tr`Sol en ${verSigno(sun)} · ` : '';
  const question = {fuego:tr('¿Qué te enciende la ilusión?'),tierra:tr('¿Qué cambio podrías ver o tocar?'),aire:tr('¿A quién le contarías tu avance?'),agua:tr('¿Cómo te gustaría sentirte?')}[ZOD[sun?.s]?.[1]];
  return esc(intro + solZones[z][3] + (question && !sun.o ? ' '+question : ''));
}
function solFields(id,v) {
  const z = v.zone ?? solArea[id];
  return tr`<label>¿Qué podría frenarte?<input id="solIf" type="text" maxlength="100" placeholder="Si me falta tiempo…" value="${esc(v.obstacle ?? A.yo.freno ?? '')}"></label>
  <label>¿Qué harías entonces en 15 minutos?<input id="solTiny" type="text" maxlength="100" placeholder="${solZones[z][4]}" value="${esc(v.tiny || '')}"></label>
  <label>Zona de la imagen<select id="solZone">${solSelect(z)}</select></label>`;
}
function solPlan(id,v,o) {
  const zone = v.zone ?? solArea[id], tiny = v.tiny || solZones[zone][4];
  if (v.tiny && o.k === 'pasos' && o.s[0]?.[0] !== tiny) o.s.unshift([tiny,0,uid()]);
  return {zone, tiny, si:v.obstacle || '', haz:v.obstacle ? tiny : ''};
}

function drawSolMap() {
  const map = S.solMap !== false && !document.body.classList.contains('sizing') && !!S.goals.length;
  $('board').classList.toggle('mapSol',map);
  $('solMap').hidden = !S.goals.length;
  $('solMap').textContent = map ? tr('Ver tablero libre') : tr('Ver nueve zonas');
  if (!map) return;
  const counts = Array(9).fill(0);
  function put(el,z) {
    el.style.setProperty('--row',1+Math.floor(z/3)+3*counts[z]++);
    el.style.setProperty('--col',1+z%3);
  }
  for (const tile of $('board').querySelectorAll('[data-tile]')) {
    const g=S.goals[+tile.dataset.tile], z=solZone(g);
    put(tile,z);
    const label=document.createElement('span');
    label.className='zoneSol'; label.textContent=solZones[z][0];
    const b=tile.querySelector('.pick');
    b.append(label);
    if (!b.querySelector('b')) { const n=document.createElement('b'); n.textContent=g.n; b.append(n); }
  }
  solZones.forEach(([name,id,symbol],z)=>{
    if (counts[z]) return;
    const b=document.createElement('button');
    b.className='emptySol'; b.dataset.zone=z;
    b.innerHTML='<span>'+symbol+'</span>'+name;
    b.setAttribute('aria-label',tr`Añadir meta de ${name}`);
    b.onclick=()=>{ startOnb('mas'); A.pick=[id]; step=pages().indexOf(id); drawOnb(); };
    put(b,z); $('board').append(b);
  });
}
const solMood = {
  calma:[tr('En calma'),tr('Mantén el ritmo que ya te sienta bien.')],
  ilusion:[tr('Con ilusión'),tr('Usa ese impulso para empezar un paso concreto.')],
  cansancio:[tr('Con cansancio'),tr('Una pausa también cuenta. Puedes elegir un paso de dos minutos.')],
  inquietud:[tr('Con preocupación'),tr('Separa lo que depende de ti y deja el resto para después.')],
  tristeza:[tr('Con tristeza'),tr('Ve con suavidad. Si te apetece, comparte este momento con alguien de confianza.')],
  mixto:[tr('Con sentimientos mezclados'),tr('No tienes que resolverlo todo hoy. Elige una cosa que te importe.')],
  libre:[tr('Prefiero no definirlo'),tr('Date permiso para elegir tu propio ritmo.')]
};
function solRead(text) {
  const H=HABLA, crudo=norm(text), fijo=(H.primero && crudo.match(H.primero) || []).join(' ');
  const s=(H.primero ? crudo.replace(H.primero,' ') : crudo).replace(H.niega,' ')+(fijo && ' '+fijo); // «no estoy cansada» no es cansancio
  const animo=H.sinGanas ? s.replace(...H.sinGanas) : s;
  const found=Object.entries(H.animo).filter(([,re])=>re.test(animo));
  const thought=H.exige.test(s) ? tr('¿Cómo sería un primer intento suficientemente bueno?') :
    H.tiempo.test(s) ? tr('¿Qué puedes posponer para dejar un rato libre?') :
    H.ayuda.test(s) ? tr('¿A quién podrías pedirle compañía para dar el primer paso?') :
    tr('¿Qué te gustaría conservar de esta semana?');
  return {mood:found.length>1?'mixto':found[0]?.[0] || 'libre', thought};
}

let solToday='', solMoon='', solFrame='', solGoal;
const solCycle = () => Math.floor(Date.parse(now+'T00:00:00Z')/86400000);
const solIndex = () => Math.max(0, Math.floor((Math.min(mins(clock()),mins(S.me.to)-1)-mins(S.me.from))/120));
const solWeekDue = () => !S.sol?.next || S.sol.next<=now;
function solSky() {
  if (solToday===now) return;
  solToday=now; solMoon='';
  const day=now;
  api.chart({fecha:day,hora:'',lugar:null}).then(c=>{
    if (day!==now) return;
    const moon=pos(c, 'Luna'), sun=pos(c, 'Sol');
    const phase=Math.round(((moon.l-sun.l+360)%360)/45)%8;
    solMoon=[tr('Luna nueva'),tr('Luna creciente'),tr('Cuarto creciente'),tr('Gibosa creciente'),tr('Luna llena'),tr('Gibosa menguante'),tr('Cuarto menguante'),tr('Luna menguante')][phase]+' · '+tr(moon.s);
    if ($('solDialog').open) $('solMoon').textContent=tr`${solMoon} · referencia 12 h UTC`;
  }).catch(()=>{ solMoon=''; });
}
function solReading(g) {
  const c=S.me.carta, sun=solSign(c);
  const natal=[sun && [tr('Sol'),sun],c?.planetas?.[1] && [tr('Luna'),c.planetas[1]],c?.asc && [tr('Ascendente'),c.asc]].filter(Boolean);
  const pair=natal.length && natal[(solCycle()+solZone(g))%natal.length];
  const element=pair && !pair[1].o && ZOD[pair[1].s]?.[1];
  const ideas={
    fuego:[tr('Da el primer paso antes de buscar la manera perfecta.'),tr('¿Qué decisión te devolvería la ilusión?'),tr('Celebra algo que te atreviste a intentar.')],
    tierra:[tr('Prepara un rincón para tu proyecto.'),tr('¿Qué avance podrías comprobar esta noche?'),tr('Repite un gesto sencillo que ya te funcionó.')],
    aire:[tr('Cuenta tu idea en una frase.'),tr('¿Qué pregunta abriría otra posibilidad?'),tr('Pide una segunda mirada a alguien de confianza.')],
    agua:[tr('¿Qué parte de tu sueño te da calma?'),tr('Busca una imagen que te recuerde por qué empezaste.'),tr('Escucha tu ritmo antes de elegir el siguiente paso.')],
    libre:[tr('¿Qué parte de esta imagen te invita a actuar?'),tr('Elige algo pequeño que puedas terminar hoy.'),tr('Imagina un día normal con tu meta cumplida.')]
  };
  const prompts=ideas[element]||ideas.libre;
  return (pair ? tr`${pair[0]} natal en ${verSigno(pair[1])} · ` : tr('Intención de hoy · ')) + prompts[(solCycle()+Math.floor(solCycle()/3)+solZone(g))%3];
}
const solStep = g => g.k==='pasos' ? nextOf(g)?.x || (g.s.length ? '' : g.tiny || solZones[solZone(g)][4]) :
  finished(g) ? '' : g.tiny || solZones[solZone(g)][4];
function solMessage(g) {
  const tiny=solStep(g), i=solIndex(), last=S.sol?.history?.at(-1);
  if (!tiny) return tr`¡Mira cuánto has avanzado! Celebra lo que lograste con «${g.n}».`;
  if (i===0) return solReading(g);
  if (i===2 && g.si && g.haz) return tr`Si hoy aparece ese obstáculo («${g.si}»), prueba tu plan · ${g.haz}.`;
  const tips=[tr('Un paso pequeño también abre camino.'),tr('¿Y si empiezas por dos minutos?'),tr('Vuelve a mirar tu imagen. ¿Qué te ilusiona?'),tr('Hoy puedes ir a tu ritmo.'),tr('Lo que practicas hoy te prepara para mañana.'),tr('Una pausa puede ayudarte a volver con ganas.'),tr('Celebra el intento, incluso si queda camino.'),tr('Date un momento para elegir lo esencial.'),tr('Tu meta puede crecer despacio.'),tr('A veces basta con dejar todo preparado.'),tr('Reconoce algo que ya has aprendido.')];
  const line=i===1 && last && solMood[last.mood] && last.d>=NEXT(-7) ? solMood[last.mood][1] : tips[(solCycle()+i)%tips.length];
  return line+' '+tiny.replace(/[.]+$/,'')+'.';
}

function drawSol(force=false) {
  if (!S || !$('solHome')) return;
  document.documentElement.classList.toggle('solStill',!!S.sol?.still);
  const g=S.goals[S.sel];
  $('solHome').hidden=!g; $('solWeekly').hidden=!g;
  if (!g) return;
  solSky();
  const frame=[now,solIndex(),g.id,S.sol?.paused,solWeekDue()].join('/');
  if (!force && frame===solFrame) return;
  solFrame=frame;
  $('solWeekly').textContent=solWeekDue()?tr('¿Cómo estás esta semana?'):tr('Mi semana');
  $('solHeader').textContent=tr`Don Sol · ${S.sol?.paused?tr('En pausa'):solIndex()?tr('Una pausa'):tr('Tu día')}  ↗`;
  $('solSay').textContent=S.sol?.paused?tr('Toca para hablar conmigo.'):solMessage(g);
  if ($('solDialog').open && solGoal===g && solIndex()) $('solTip').textContent=solMessage(g);
}

function solOpen(weekly=false) {
  const g=solGoal=S.goals[S.sel]; if (!g) return startOnb();
  const dlg=$('solDialog'), last=S.sol?.history?.at(-1), step=solStep(g);
  dlg.innerHTML=tr`<div class="mh"><span class="solKicker">Don Sol · Guía de tu tablero</span><button class="txt" id="solClose">Cerrar</button></div>
    <h2>${esc(g.n)}</h2>
    <p id="solTip"></p><button class="go" id="solChat">Hablar con Don Sol</button><div class="softBox"><span class="solKicker">Horóscopo simbólico · ${fmt(date(now),{day:'numeric',month:'long'})}</span>
    <p>${esc(solReading(g))}</p><p id="solMoon" class="note"></p>
    <button class="txt" id="solChart">${S.me.carta?tr('Ver mi carta natal'):tr('Añadir carta opcional')}</button></div>
    ${step?tr`<p><b>Mi paso pequeño</b> · ${esc(step)}</p>
    <button id="solTask" class="go">Añadir a hoy · 15 min</button>`:''}
    <details id="solWeek" ${weekly?'open':''}><summary>¿Cómo te has sentido esta semana?</summary>
    <p class="note">Solo leo lo que escribas aquí. Te propongo una lectura por palabras clave y tú la corriges. El texto se descarta al cerrar.</p>
    <label>¿Qué te dio energía y qué te costó?<textarea id="solJournal" rows="3" maxlength="1600" placeholder="Estos días me he sentido…"></textarea></label>
    <button id="solRead" class="soft">Reflexionar conmigo</button>
    <div id="solReply" hidden aria-live="polite">
    <label>¿Te representa esta lectura?<select id="solMood">${Object.entries(solMood).map(([k,v])=>tr`<option value="${k}">${v[0]}</option>`).join('')}</select></label>
    <p id="solAdvice"></p><p id="solThought"></p>
    <p class="note">Al guardar conservo fecha y emoción elegida de las últimas ocho revisiones en la agenda local y sus copias. Puedes omitirlo.</p>
    <button id="solKeep" class="go">Guardar mi elección</button></div>
    <button id="solLater" class="txt">Omitir esta semana</button>
    <p id="solHistory" class="note"></p><button id="solForget" class="txt">Borrar historial local</button></details>
    <details><summary>Zona y preferencias</summary>
    <label>Zona en el tablero<select id="solMove">${solSelect(solZone(g))}</select></label>
    <label><input id="solPause" type="checkbox" ${S.sol?.paused?'checked':''}>Pausar mensajes en el tablero</label>
    <label><input id="solStill" type="checkbox" ${S.sol?.still?'checked':''}>Dejar al guía quieto</label>
    <p class="note">Cada dos horas desde las ${esc(S.me.from)} hasta las ${esc(S.me.to)}, dentro de AV. La lectura astrológica es una invitación a reflexionar.</p>
    </details><p role="status" id="solStatus"></p>`;
  $('solMoon').textContent=solMoon ? tr`${solMoon} · referencia 12 h UTC` : '';
  $('solTip').textContent=solIndex()?solMessage(g):tr`Imagina tu meta un momento. ${solZones[solZone(g)][3]}`;
  const state=()=>S.sol ||= {};
  const history=()=>{
    const entries=S.sol?.history || [];
    $('solHistory').textContent=entries.map(x=>x.d+' · '+(solMood[x.mood]?.[0] || tr('Sin etiqueta'))).join(' / ');
    $('solForget').hidden=!entries.length;
  };
  history();
  $('solClose').onclick=()=>dlg.close();
  $('solChat').onclick=()=>{ dlg.close(); abreMaestro(); };
  $('solChart').onclick=()=>{ dlg.close(); openChart(false); };
  $('solMove').onchange=e=>{g.zone=Number(e.target.value); S.solMap=true; save(); drawBoard(); dlg.close();};
  for (const [id,k] of [['solPause','paused'],['solStill','still']]) $(id).onchange=e=>{state()[k]=e.target.checked;save();drawSol(true);};
  $('solRead').onclick=()=>{
    const {mood,thought}=solRead($('solJournal').value);
    $('solMood').value=mood; $('solThought').textContent=thought;
    $('solReply').hidden=false; $('solMood').onchange();
  };
  $('solJournal').oninput=()=>{ $('solReply').hidden=true; };
  $('solMood').onchange=()=>{
    const mood=$('solMood').value;
    const repeats=S.sol?.history?.slice(-2).filter(x=>x.mood===mood).length===2;
    $('solAdvice').textContent=(repeats && mood!=='libre' ? tr('También elegiste esta emoción en las dos últimas revisiones. ¿Qué se ha repetido estos días? ') : last?tr`En tu última revisión elegiste «${solMood[last.mood]?.[0]}». `:'')+solMood[mood][1]+
      (step?tr` Para «${g.n}», puedes empezar por «${step}».`:'');
  };
  $('solKeep').onclick=()=>{
    const entries=(state().history||[]).filter(x=>x.d!==now);
    state().history=[...entries,{d:now,mood:$('solMood').value}].slice(-8);
    state().next=NEXT(7); if (!save()) return;
    drawSol(true); dlg.close();
  };
  $('solLater').onclick=()=>{state().next=NEXT(7);save();drawSol(true);dlg.close();};
  $('solForget').onclick=()=>{state().history=[];save();drawSol(true);dlg.close();};
  if ($('solTask')) $('solTask').onclick=()=>{
    if (!S.goals.includes(g) || step!==solStep(g)) return dlg.close();
    if (on(now).some(t=>t.m===g.id && t.x===step)) { $('solStatus').textContent=tr('Este paso ya está en la agenda de hoy.');return; }
    const before=JSON.stringify(S);
    addTask(step,now,'',catOf(g),'','',{m:g.id,p:nextOf(g)?.p||'',duration:15,energy:'low'});
    dlg.close();goTo(now);paint();if(savedLocally)removed(tr('Paso añadido a hoy'),before);
  };
  dlg.onclose=()=>dlg.replaceChildren();
  dlg.showModal();
  if (weekly) $('solJournal').focus();
}
$('solHome').innerHTML=solScene+'<span class="solText"><small id="solHeader"></small><span aria-live="polite" id="solSay"></span></span>';
$('solHome').onclick=()=>solOpen();
$('solWeekly').onclick=()=>abreMaestro(true);
$('solMap').onclick=()=>{S.solMap=S.solMap===false;save();drawBoard();};
$('solAsk').onclick=()=>startOnb(S.goals.length?'mas':'');
setInterval(()=>drawSol(),30000);
