'use strict';
const Ruta = (() => {
  const tabs=[
    ['home','Hoy','Today','M3 11 12 3l9 8v10h-6v-7H9v7H3Z'],
    ['calendar','Calendario','Calendar','M4 5h16v16H4zM4 10h16M8 3v4m8-4v4M8 14h1m3 0h1m3 0h1M8 17h1m3 0h1'],
    ['health','Salud','Health','M20 5c-3-3-6-2-8 1-3-4-10-4-10 3 0 4 5 8 10 12 5-4 10-8 10-12q0-2-2-4ZM3 12h5l2-3 3 6 2-3h6'],
    ['goals','Metas','Goals','M20 11a9 9 0 1 1-7-8M16 12a4 4 0 1 1-4-4M12 12l8-8M17 7V4l3-2v3h3l-3 3h-3'],
    ['finance','Finanzas','Finance','M20 9V6H4a2 2 0 0 1 0-4h13v4M2 4v15q0 2 2 2h16v-5M21 10h-5a3 3 0 0 0 0 6h5zM16 13h.3'],
    ['vision','Vision board','Vision board','M3 3h7v10H3zM14 3h7v6h-7zM14 13h7v8h-7zM3 17h7v4H3z'],
    ['dots','Año en puntos','Year in dots','M5 5h.2M12 5h.2M19 5h.2M5 12h.2M12 12h.2M19 12h.2M5 19h.2M12 19h.2M19 19h.2'],
    ['reset','Cierre mensual','Monthly reset','M4 10a8 8 0 1 1 2 8M4 4v6h6M12 8v5l3 2'],
    ['settings','Ajustes','Settings','M4 6h3m4 0h9M4 12h9m4 0h3M4 18h3m4 0h9M7 6a2 2 0 1 0 4 0a2 2 0 1 0-4 0M13 12a2 2 0 1 0 4 0a2 2 0 1 0-4 0M7 18a2 2 0 1 0 4 0a2 2 0 1 0-4 0']
  ];
  const paths={sun:'M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M7 12a5 5 0 1 0 10 0a5 5 0 1 0-10 0',moon:'M20 15a9 9 0 0 1-11-12 9 9 0 1 0 11 12Z',drop:'M12 2Q5 11 5 15a7 7 0 0 0 14 0q0-4-7-13Z',walk:'M12 6a2 2 0 1 0 0-4 2 2 0 1 0 0 4M6 13l2-4 4-1 4 4 3 1M12 8l-1 6 4 3 1 5M11 14l-2 4-4 3',book:'M12 6q-4-3-10-2v15q6-1 10 2 4-3 10-2V4q-6-1-10 2v15',leaf:'M4 20Q0 5 21 3q0 20-17 17ZM4 20 15 10',star:'M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z',plus:'M4 12h16M12 4v16',check:'M4 12l5 5L20 6',menu:'M3 6h18M3 12h18M3 18h18'};
  const icon=id=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${id==='dots'?3.6:1.75}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]||tabs.find(t=>t[0]===id)?.[3]||paths.star}"/></svg>`;
  const HABITOS=['Un momento de calma','Beber agua','Leer un poco','Salir a caminar'], verHabito=h=>HABITOS.includes(h.name)?tr(h.name):h.name; // los ejemplos se guardan en español y se enseñan en el idioma elegido
  const defaults=()=>({habits:HABITOS.map((name,i)=>({name,id:'h'+i})),
    days:{},entries:[],months:{},years:{},mode:'auto',unit:'EUR',water:8,sleep:8,steps:8000,workouts:3,start:'home'});
  const data=()=>S.ruta ||= defaults();
  const dayLog=k=>data().days[k]||{};
  const updateDay=k=>data().days[k] ||= {};
  const labels=t=>tr(t[1]);
  const options=(a,v)=>a.map(([k,t])=>`<option value="${esc(k)}" ${k===v?'selected':''}>${esc(t)}</option>`).join('');
  const title=(name,action='')=>`<div class="rTitle"><h2>${name}</h2>${action}</div>`;
  const link=(r,txt)=>`<button class="txt" data-route="${r}">${txt} ↗</button>`;
  const action=(id,txt)=>`<button type="button" class="soft" data-act="${id}">${txt}</button>`;
  const confButton=()=>action('config',tr('Personalizar'));
  const bar=(n,max,color='var(--ac)')=>`<div class="rBar"><i style="width:${max?Math.min(100,Math.max(0,100*n/max)):0}%;background:${color}"></i></div>`;
  const edit=(label,id,v='',type='text',extra='')=>`<label class="rField">${label}<input type="${type}" id="${id}" value="${esc(String(v??''))}" ${extra}></label>`;
  const metric=(label,value,detail='')=>`<div class="rMetric"><small>${label}</small><strong>${value}</strong>${detail}</div>`;
  const stats=(items)=>`<div class="rStats">${items.join('')}</div>`;
  const dateRow=(id,k,max='')=>edit(tr('Fecha'),id,k,'date',`required min="1900-01-01" max="${max||'2199-12-31'}"`);
  const frac=(v,m)=>Math.min(1,Math.max(0,(v||0)/(m||1)));
  const pct=(v,m)=>Math.round(frac(v,m)*100);
  const palette=['#ed795c','#6a9cdb','#409d88','#bf85b9'];
  const unitList=['EUR','USD','GBP','CHF','MXN','COP','ARS','PEN','BRL','CAD','AUD'];
  let page='home', healthDay, year, period, lens='all',ready=false, timer, calMode='month', tablero='mural';
  const routeNow=()=>date(now).getFullYear();
  const monthName=m=>fmt(date(m+'-01'),{month:'long',year:'numeric'});
  const monthShift=(m,n)=>{const d=date(m+'-01'); d.setMonth(d.getMonth()+n);return key(d).slice(0,7);};
  const monthNav=()=>tr`<div class="rNav"><button data-act="prev" aria-label="Mes anterior">‹</button><strong>${monthName(period)}</strong><button data-act="next" aria-label="Mes siguiente">›</button></div>`;
  const yearNav=()=>tr`<div class="rNav"><button data-act="backYear" aria-label="Año anterior">‹</button><b>${year}</b><button data-act="nextYear" aria-label="Año siguiente">›</button></div>`;
  const money=n=>new Intl.NumberFormat(IDIOMA.loc,{style:'currency',currency:data().unit,minimumFractionDigits:2,maximumFractionDigits:2}).format(n/100);
  const cash=m=>{
    const rows=data().entries.filter(e=>e.date.startsWith(m)&&e.unit===data().unit).sort((a,b)=>b.date.localeCompare(a.date));
    const sum=type=>rows.filter(e=>e.type===type).reduce((s,e)=>s+e.value,0);
    return {rows,income:sum('in'),spent:sum('out'),saved:sum('save')};
  };
  const entryMonth=m=>data().months[m] ||= {};
  const toCents=s=>Math.round(Number(s)*100);
  const goalTheme=y=>data().years[y]?.focus || '';
  function appearance(){
    const h=new Date().getHours(), mode=data().mode;
    const dark=mode==='night'||(mode==='auto'&&(h>=20||h<7||S.skin==='noche'));
    document.documentElement.dataset.light=dark?'night':'day';
    $('lightMode').innerHTML=icon(dark?'sun':'moon');
    $('lightMode').title=dark?tr('Pasar a modo día'):tr('Pasar a modo noche');
    $('lightMode').setAttribute('aria-label',$('lightMode').title);
  }
  function navigation(){
    const r=data();
    $('yearBrand').textContent=routeNow();
    $('navProfile').textContent=S.me.name||tr('Mi perfil');
    $('navInitial').textContent=Array.from(S.me.name||'AV')[0].toUpperCase();
    for(const t of tabs){
      const b=$('nav-'+t[0]) || $('settings');
      b.innerHTML=icon(t[0])+'<span>'+labels(t)+'</span>';
      b.setAttribute('aria-label',labels(t)); b.title=labels(t);
      if(t[0]===page)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current');
    }
    $('routeHeading').textContent=labels(tabs.find(t=>t[0]===page));
    $('rClock').textContent=fmt(date(now),{weekday:'long',day:'numeric',month:'long'});
    $('sizes').hidden=page!=='home'||!S.paneles;
    $('focusNow').hidden=$('diago').hidden=!['home','calendar'].includes(page);
    appearance();
  }
  function home(){
    const r=data(),h=new Date().getHours(), greeting=document.documentElement.dataset.light==='night'?tr('Buenas noches'):h<14?tr('Buenos días'):tr('Buenas tardes');
    const wish=goalTheme(routeNow()) || S.goals[S.sel]?.n || tr('¿Qué quieres conseguir este año?');
    return tr`<div class="summit">${vistaDelValle()}<div class="summitText">
      <small>MI RUTA · ${routeNow()}</small>
      <h2>${greeting}${S.me.name?IDIOMA.coma+'<br>'+esc(S.me.name):''}</h2>
      <button data-route="goals">${esc(wish)}　↗</button>
    </div><button class="skyPill" data-act="chart">${icon('moon')}${S.me.carta?esc(verSigno(S.me.carta.planetas[0])):tr('Mi carta natal')}</button></div>
    <div class="hoy"><article>${title(tr('Agenda'),link('calendar',tr('Abrir')))}<strong id="hoyCuenta"></strong><div id="hoyBarra"></div><ul id="hoyLista"></ul>
      <form id="hoyForm"><input type="text" id="hoyX" placeholder="Nueva tarea" aria-label="Nueva tarea" maxlength="160"><button class="go">Añadir</button></form></article>
    <div><article id="hoyPaso"></article><article class="hoySol"><button type="button" class="solHome" data-act="sol">${solScene}<span class="solText"><span id="hoySol"></span></span></button>
      <div class="row"><button type="button" class="soft" data-act="maestro">Hablar con Don Sol</button><button type="button" class="txt" data-si="abre">Tu signo hoy</button></div></article></div></div>
    <div id="habitCards"></div>
    <div class="masPaneles"><button type="button" class="soft" data-act="paneles" aria-expanded="${!!S.paneles}">${tr('Todos mis paneles')}</button></div>`;
  }
  function habits(){
    const r=data(), checked=dayLog(now).done||[], all=r.habits.filter(h=>!h.archived);
    $('habitCards').innerHTML=tr`${title(tr('Mis hábitos'),tr`<span class="note">${all.filter(h=>checked.includes(h.id)).length} de ${all.length} hábitos de hoy</span><button class="txt" data-act="config">Editar hábitos</button>`)}<div class="habits">${all.map(item=>{
        const i=r.habits.indexOf(item)%4;
        const days=Array.from({length:7},(_,i)=>NEXT(i-6));
        return tr`<button class="habit hue${i}" data-habit="${esc(item.id)}" aria-pressed="${checked.includes(item.id)}">
          <span>${icon(['leaf','drop','book','walk'][i])}<strong>${esc(verHabito(item))}</strong><i>${icon('check')}</i></span><small>7 días <span>${days.map(k=>`<i class="${dayLog(k).done?.includes(item.id)?'filled':''}"></i>`).join('')}</span></small></button>`;
      }).join('')}</div>`;
  }
  function pulse(){ // lo que hay que hacer hoy, el paso de una meta y Don Sol; se repinta sin tocar lo que se está escribiendo
    if(!$('hoyLista'))return;
    const list=on(now), done=list.filter(t=>t.done.includes(now)).length, foco=document.activeElement?.dataset?.hoy;
    const filas=[...overdue().map(t=>({t,o:0,sub:TIPO.atraso})),...list.map(t=>({t,h:t.h,o:1,ok:t.done.includes(now),sub:goal(t.m)?.n})),...evOn(now).map(e=>({h:e.h,x:e.x,o:1,sub:tr('Cita')}))]
      .sort((a,b)=>a.o-b.o||(a.h||'99').localeCompare(b.h||'99'));
    const ver=filas.length>7?[...filas.filter(f=>!f.ok),...filas.filter(f=>f.ok)].slice(0,7):filas; // lo hecho se queda en su sitio: si saltara, un doble clic marcaría la siguiente
    $('hoyCuenta').textContent=list.length?tr`${done} de ${list.length} tareas`:filas.length?'':tr('Tu día está libre');
    $('hoyBarra').innerHTML=list.length?bar(done,list.length):'';
    $('hoyLista').innerHTML=ver.map(f=>`<li class="${f.o?'':'atras'}">${f.h?`<time>${f.h}</time>`:''}${f.t?box('hoy',f.t.id,f.t.x,f.ok,f.sub):`<span class="cita">${esc(f.x)}<small class="gtag">${esc(f.sub)}</small></span>`}</li>`).join('')
      +(filas.length>ver.length?`<li><button type="button" class="txt" data-route="calendar">+ ${filas.length-ver.length} ↗</button></li>`:'');
    if(foco)$('hoyLista').querySelector(`[data-hoy="${foco}"]`)?.focus();
    const g=S.goals.find(g=>!finished(g)), s=S.goals[S.sel];
    $('hoyPaso').innerHTML=tr`${title(tr('Mi próximo paso'),link('goals',tr('Ver ruta')))}<strong>${g?esc(nextOf(g)?.x||g.n):tr('Elige una meta')}</strong>${g?bar(progress(g)[0]*100,100):''}<p>${g?`${esc(g.n)} · ${esc(progress(g)[1])}`:tr('Define una acción pequeña para hoy.')}</p>`;
    $('hoySol').textContent=!s||S.sol?.paused?tr('Toca para hablar conmigo.'):solMessage(s);
  }
  const escribe=(foco=true)=>{ // lleva a donde se escribe una tarea, aunque los paneles estén recogidos
    const cerca=page==='calendar'||page==='home'&&S.paneles;
    if(foco&&page==='home'&&!S.paneles)return $('hoyX').focus();
    if(!cerca)visit('calendar');
    if(foco)$('tt').focus();
  };

  function healthHistory(){
    const dates=Array.from({length:28},(_,i)=>addDays(healthDay,i-27));
    const marks=dates.map(k=>dayLog(k));
    const sleep=marks.filter(x=>x.sleep!=null);
    const avg=sleep.length?(sleep.reduce((n,x)=>n+x.sleep,0)/sleep.length).toLocaleString(IDIOMA.loc,{maximumFractionDigits:1})+' h':'—';
    return tr`<article class="rFull">${title(tr('Últimos 28 días'))}
      <p>Media de sueño · <b>${avg}</b>　 Actividad registrada · <b>${marks.filter(x=>x.workout).length} días</b></p>
      <div class="history28">${dates.map((k,i)=>tr`<button data-healthday="${k}" title="${k} · ${marks[i].sleep??'—'} h · ${esc(marks[i].mood||tr('Sin ánimo registrado'))}" aria-label="Registro de ${k}">
      <i style="height:${marks[i].sleep!=null?Math.max(3,100*frac(marks[i].sleep,Math.max(data().sleep,12))):0}%"></i>
      <small>${+k.slice(8)}</small></button>`).join('')}</div>
      <p class="note">Horas de sueño por día. Pulsa una barra para revisar esa fecha. Los días sin registro no entran en la media.</p>
    </article>`;
  }
  function health(){
    const d=dayLog(healthDay),r=data(),week=perKey('week',healthDay);
    const days=Array.from({length:7},(_,i)=>addDays(week,i));
    const workouts=days.filter(k=>dayLog(k).workout).length;
    const rings=[['water',tr('Agua'),tr('vasos')],['sleep',tr('Sueño'),tr('horas')],['steps',tr('Pasos'),'pasos']];
    const moods=[tr('Con energía'),tr('En calma'),tr('Cansancio'),tr('Inquietud'),tr('Tristeza'),tr('Alegría'),tr('Mixto')];
    return tr`<div class="rGrid"><article>
      ${title(tr('Mi bienestar'),dateRow('healthDate',healthDay,now))}
      <div class="rRingBlock">
      <svg viewBox="0 0 160 160" aria-label="Progreso de mis registros" role="img">${rings.map(([id],i)=>`<circle cx="80" cy="80" r="${68-18*i}" stroke="var(--line)" stroke-width="13" fill="none"/><circle cx="80" cy="80" r="${68-18*i}" stroke="${palette[i]}" stroke-width="13" stroke-linecap="round" fill="none" transform="rotate(-90 80 80)" pathLength="100" stroke-dasharray="${pct(d[id],r[id])} 100"/>`).join('')}</svg>
      <div>${rings.map(([id,t,u],i)=>`<p><i class="rDot" style="background:${palette[i]}"></i> ${t}<br><b>${d[id]??'—'} / ${r[id]}</b> ${u}</p>`).join('')}</div></div>
      <div class="row">${action('drink',tr('+ 1 vaso'))}${action('undrink',tr('− 1 vaso'))}${confButton()}</div>
    </article><article>${title(tr('Registro del día'))}<form id="healthForm" class="rForm">
    ${edit(tr('Agua · vasos'),'rWater',d.water,'number','min="0" max="200"')}${edit(tr('Sueño · horas'),'rSleep',d.sleep,'number','min="0" max="24" step="0.1"')}
    ${edit(tr('Pasos'),'rSteps',d.steps,'number','min="0" max="999999"')}
    <label class="rField">Cómo me siento<select id="rMood">${options([['',tr('Sin registrar')],...moods.map(t=>[t,t])],d.mood)}</select></label>
    ${edit(tr('Entrenamiento · opcional'),'rWorkout',d.workout,'text',`maxlength="80" placeholder="${esc(tr('Actividad de hoy'))}"`)}
    <button class="go">Guardar registro</button></form>
    <p class="note">Registro manual · Las referencias son editables en Ajustes.</p></article>
    <article>${title(tr('Mi semana'))}<div class="weekBars">${days.map(k=>{const x=dayLog(k);return tr`<button data-healthday="${k}" ${k>now?'disabled':''} title="${k} · ${tr`${x.steps??'—'} pasos`}"><span>${rings.map(([id],i)=>`<i style="height:${pct(x[id],r[id])}%;background:${palette[i]}"></i>`).join('')}</span>${fmt(date(k),{weekday:'short'})}</button>`;}).join('')}</div>
    <p class="note">Agua, sueño y pasos respecto a tu objetivo.</p></article>
    <article>${title(tr('Entrenamientos'))}<strong class="rNumber">${workouts} / ${r.workouts}</strong>${bar(workouts,r.workouts)}
    ${days.filter(k=>dayLog(k).workout).map(k=>`<p>${fmt(date(k),{weekday:'long'})} · ${esc(dayLog(k).workout)}</p>`).join('') || tr('<p>Escribe tu actividad en el registro del día.</p>')}
    </article>${healthHistory()}</div>`;
  }
  function finances(){
    const r=data(), {rows,income,spent,saved}=cash(period), prefs=r.months[period]?.[r.unit]||{};
    const categories=new Map();
    const spendDays=new Set(rows.filter(e=>e.type==='out').map(e=>e.date));
    const clearDays=Object.entries(r.days).filter(([k,x])=>k.startsWith(period)&&x.noSpend?.includes(r.unit)&&!spendDays.has(k)).length;
    for(const e of rows) if(e.type==='out')categories.set(e.category,(categories.get(e.category)||0)+e.value);
    const names={in:tr('Ingreso'),out:tr('Gasto'),save:tr('Ahorro')};
    const end=monthShift(period,1)+'-01', last=addDays(end,-1);
    return tr`${title(tr`Resumen · ${r.unit}`,monthNav())}
    ${stats([metric(tr('Ingresos'),money(income)),metric(tr('Gastos'),money(spent)),metric(tr('Ahorro'),money(saved)),metric(tr('Disponible'),money(income-spent-saved))])}
    <div class="rGrid"><article>${title(tr('Nuevo movimiento'),confButton())}
    <form class="rForm" id="cashForm">
    <label class="rField">Tipo<select id="rType">${options(Object.entries(names),'out')}</select></label>
    ${edit(tr('Fecha'),'rDate',now.startsWith(period)?now:period+'-01','date',`required min="${period}-01" max="${last}"`)}
    ${edit(tr`Importe · ${r.unit}`,'rAmount','','number','required min="0.01" step="0.01" max="999999999"')}
    ${edit(tr('Categoría'),'rCategory','','text',`maxlength="36" placeholder="${esc(tr('Ej. Hogar'))}" required`)}
    ${edit(tr('Concepto'),'rConcept','','text',`maxlength="90" placeholder="${esc(tr('Opcional'))}"`)}<button class="go">Registrar</button></form>
    <p class="note">Disponible = ingresos − gastos − ahorro. Cada divisa tiene su propio registro manual.</p></article>
    <article>${title(tr('Mi hucha'))}<div class="savings"><div class="jar"><i style="height:${pct(saved,prefs.target)}%"></i></div><div><strong class="rNumber">${money(saved)}</strong><p>${prefs.target?tr`${pct(saved,prefs.target)} % del objetivo`:tr('Sin objetivo de ahorro')}</p></div></div>
    <form class="rForm" id="budgetForm">${edit(tr('Ahorro deseado'),'rSaving',prefs.target/100||'','number','min="0" max="999999999" step=".01"')}${edit(tr('Límite de gastos'),'rBudget',prefs.limit/100||'','number','min="0" max="999999999" step=".01"')}<button class="soft">Guardar límites</button></form></article>
    <article>${title(tr('Presupuesto'))}<strong>${money(spent)} ${prefs.limit?tr`de ${money(prefs.limit)}`:tr('en gastos')}</strong>
    ${bar(spent,prefs.limit||spent,spent>prefs.limit&&prefs.limit?'#da5252':palette[2])}
    ${[...categories.entries()].map(([k,v])=>`<p>${esc(k)} · ${money(v)}</p>${bar(v,spent,palette[1])}`).join('')}
    <p class="note">${spendDays.size} ${spendDays.size===1?tr('día con gastos'):tr('días con gastos')} · ${clearDays} sin gastos confirmados.</p>
    ${now.startsWith(period)&&!spendDays.has(now)?action('noSpend',dayLog(now).noSpend?.includes(r.unit)?tr('Desmarcar hoy sin gastos'):tr('Marcar hoy sin gastos')):''}</article>
    <article>${title(tr('Movimientos'))}<ul>${rows.map(e=>tr`<li><div class="rGrow">${esc(e.category)} · ${names[e.type]}<small>${e.date}${e.concept?' · '+esc(e.concept):''}</small></div><strong>${money(e.value)}</strong><button class="x" data-editentry="${esc(e.id)}" aria-label="Editar movimiento">${PEN}</button><button class="x" data-dropentry="${esc(e.id)}" aria-label="Eliminar movimiento">×</button></li>`).join('')||tr('<li class="no">Aún no hay movimientos.</li>')}</ul></article></div>`;
  }
  function goals(){
    const plan=data().years[year]||{}, steps=plan.steps||[];
    if(!planning)planMsg='';
    return tr`${title(tr('Mi ruta personal'),yearNav())}
    <article class="rRoad">${title(tr`¿Qué quiero conseguir en ${year}?`)}
    <form id="roadForm">
    ${edit(tr('Mi intención del año'),'rWish',plan.focus,'text',`maxlength="130" placeholder="${esc(tr('Lo que me importa de verdad'))}"`)}
    <div class="quarters">${[tr('Ene – Mar'),tr('Abr – Jun'),tr('Jul – Sep'),tr('Oct – Dic')].map((q,i)=>tr`<div class="hue${i}">
    ${edit(q,'quarter'+i,steps[i]?.text,'text',`maxlength="95" placeholder="${esc(tr('Un hito posible'))}"`)}<label class="rField">Se cumple con<select id="link${i}">${options([['',tr('Lo marco yo')],...(S.goals.length?[['*',tr('Todas mis metas')]]:[]),...S.goals.map(g=>[g.id,g.n])],linkedHit(steps[i])?steps[i].m:'')}</select></label><label><input id="hit${i}" type="checkbox" ${hitDone(steps[i],year,i)?'checked':''}> <span id="hs${i}">Conseguido</span></label></div>`).join('')}</div>
    <button class="go">Guardar mi ruta</button><span class="note" id="hitCount"></span></form></article>
    <article id="yearPlan" data-y="${year}"></article>
    <div class="rGrid" id="goalCards"></div>`;
  }
  function goalCards(){
    const last=data().months[monthShift(now.slice(0,7),-1)]?.priority,list=monthPlan(now.slice(0,7));
    $('goalCards').innerHTML=`<article>${title(tr('Metas activas'),link('vision','Vision board'))}
    ${S.goals.map((g,i)=>`<button class="roadGoal" data-rgoal="${i}"><strong>${esc(g.n)} ↗</strong>${bar(progress(g)[0],1)}<small>${esc(progress(g)[1])} · ${esc(nextOf(g)?.x||tr('Ver meta'))}</small></button>`).join('')||tr('<p>Define una meta con Don Sol y conviértela en pasos.</p>')}
    ${action('create',tr('Crear con Don Sol'))}</article>
    <article>${title(tr('Este mes'),link('reset',tr('Revisar')))}<p>${last?tr`<b>Mi prioridad:</b> ${esc(last)}`:tr('Elige qué te gustaría cambiar en tu próxima revisión.')}</p>
    ${list.length?`<ul id="nowPlan">${list.map(([g,o])=>`<li><div class="rGrow">${esc(o[0])}${o[1]?' ✓':''}<small>${esc(g.n)}</small></div></li>`).join('')}</ul>`:tr('<p>Tu plan no tiene objetivos para este mes. Repártelo arriba o escribe uno abajo.</p>')}${action('writeGoal',tr('Escribir un objetivo'))}</article>`;
  }
  function hits(){ // estado de cada hito, también con lo que aún no se ha guardado
    if(page!=='goals'||!$('roadForm'))return;
    let n=0;
    for(let i=0;i<4;i++){
      const m=$('link'+i).value,box=$('hit'+i),list=m?quarterGoals(m,year,i):[];
      if(m)box.checked=hitDone({m},year,i);
      box.disabled=!!m;if(box.checked)n++;
      $(`hs${i}`).textContent=!m?tr('Conseguido'):list.length?tr`${list.filter(o=>o[1]).length} de ${list.length}${list.length===1?tr(' objetivo'):tr(' objetivos')}`:tr('Aún sin objetivos en el plan');
    }
    $('hitCount').textContent=tr`${n} de 4 hitos`;goalCards();
  }
  function monthGoals(){
    const next=monthShift(period,1),list=S.month[period]||[],then=S.month[next]||[],left=next>=now.slice(0,7)&&period<=now.slice(0,7)?leftOf(period).length:0;
    const line=(o,b='')=>`<li>${b}<div class="rGrow">${esc(o[0])}<small>${esc(goal(o[3]?.m)?.n||tr('Objetivo propio'))}${o[2]&&!o[1]?tr(' · pasado al mes siguiente'):''}</small></div></li>`;
    $('monthGoals').innerHTML=`<article>${title(tr`Objetivos de ${bajaFecha(monthName(period))}`,tr`<span class="note">${list.filter(o=>o[1]).length} de ${list.length}</span>`)}
    <ul>${list.map((o,i)=>line(o,tr`<input type="checkbox" data-rmonth="${i}" ${o[1]?'checked':''} ${o[3]?.q&&period>now.slice(0,7)?'disabled':''} aria-label="Cumplido: ${esc(o[0])}">`)).join('')||tr('<li class="no">No había objetivos este mes.</li>')}</ul>
    ${left?action('bring',tr`Pasar ${left===1?tr('el pendiente'):tr`los ${left} pendientes`} a ${bajaFecha(monthName(next))}`):''}</article>
    <article>${title(tr`Ya previsto para ${bajaFecha(monthName(next))}`,link('goals',tr('Ver plan')))}<ul>${then.map(o=>line(o)).join('')||tr('<li class="no">Todavía nada.</li>')}</ul></article>`;
  }
  function yearDots(){
    const r=data(), today=now, selection=[['all',tr('Actividad')],['tasks',tr('Tareas')],['habits',tr('Hábitos')],['health',tr('Salud')],['cash',tr('Ahorro')]];
    const dates=new Set(S.tasks.flatMap(t=>t.done)), savings=new Set(r.entries.filter(e=>e.type==='save').map(e=>e.date));
    const hits=k=>{const d=dayLog(k); const v=[dates.has(k),!!d.done?.length,!!(d.sleep!=null||d.steps!=null||d.water!=null||d.mood||d.workout),savings.has(k)];
      return lens==='all'?v.some(Boolean):v[selection.findIndex(([id])=>id===lens)-1];};
    let count=0,total=0;
    const months=Array.from({length:12},(_,i)=>{
      const m=year+'-'+pad(i+1), n=new Date(year,i+1,0).getDate();
      return `<div class="rDotMonth"><strong>${fmt(date(m+'-01'),{month:'long'})}</strong><div>
      ${'LMXJVSD'.split('').map(l=>'<span>'+l+'</span>').join('')}
      ${'<span></span>'.repeat((date(m+'-01').getDay()+6)%7)}
      ${Array.from({length:n},(_,j)=>{
        const k=m+'-'+pad(j+1),active=hits(k);if(active)count++;total++;
        return `<button data-rdate="${k}" class="${active?'marked':''} ${k===today?'dotToday':''} ${k>today?'future':''}" title="${k} · ${active?tr('Con registro'):tr('Sin registro')}" aria-label="${k} · ${active?tr('Con registro'):tr('Sin registro')}">${j+1}</button>`;
      }).join('')}</div></div>`;
    }).join('');
    return tr`${title(tr('Mis días'),yearNav())}<article>
    <div class="rTitle"><strong>${count} ${count===1?tr('día'):tr('días')} con registro de ${total}</strong><div class="rNav">${selection.map(([id,t])=>`<button data-lens="${id}" aria-pressed="${lens===id}">${t}</button>`).join('')}</div></div>
    ${bar(count,total)}<p class="note">El color indica actividad registrada. El contorno marca hoy. Pulsa una fecha para abrir la agenda.</p>
    <div class="dotsGrid">${months}</div></article>`;
  }
  function reset(){
    const m=data().months[period]||{},next=monthShift(period,1),entries=Object.entries(data().days).filter(([k])=>k.startsWith(period));
    const tasks=S.tasks.reduce((n,t)=>n+t.done.filter(k=>k.startsWith(period)).length,0);
    const {saved}=cash(period);
    return tr`${title(tr('Una pausa para revisar'),monthNav())}
    ${stats([metric(tr('Tareas hechas'),tasks),metric(tr('Hábitos marcados'),entries.reduce((n,[,x])=>n+(x.done?.length||0),0)),metric(tr('Días con entrenamiento'),entries.filter(([,x])=>x.workout).length),metric(tr`Ahorro · ${data().unit}`,money(saved))])}
    <div class="rGrid" id="monthGoals"></div>
    <article>${title(tr('Mi revisión'))}<form id="rReset" class="rForm">
    ${[['wins',tr('¿Qué salió bien?')],['letgo',tr('¿Qué quiero dejar atrás?')],['keep',tr('¿Qué me dio energía?')],['priority',tr`Mi prioridad para ${bajaFecha(monthName(next))}`]].map(([k,t])=>`<label class="rField">${t}<textarea id="reset-${k}" rows="3" maxlength="${k==='priority'?120:600}">${esc(m[k]||'')}</textarea></label>`).join('')}
    <label class="rToggle"><input type="checkbox" id="toMonth">Añadir la prioridad a los objetivos de ${bajaFecha(monthName(next))}</label>
    <button class="go">Guardar revisión</button></form><p class="note">Las revisiones anteriores se conservan. Puedes volver a ellas con las flechas del mes.</p></article>`;
  }

  function vision(){
    return tr`<div class="rTitle"><div class="rNav">${[['mural',tr('Mi mural')],['metas',tr('Metas')]].map(([k,t])=>`<button data-tablero="${k}" aria-pressed="${k===tablero}">${t}</button>`).join('')}</div>
    <div class="row"><button type="button" class="soft" data-si="abre">${tr('Tu signo hoy')}</button>${action('maestro',tr('Hablar con Don Sol'))}${action('chart',tr('Carta natal'))}${action('create',tr('Crear con Don Sol'))}</div></div>${tablero==='metas'?tr('<p class="note">Selecciona una imagen para ver su progreso y el siguiente paso.</p>'):'<div id="mural"></div>'}`;
  }
  function calendar(){
    const dates=calMode==='week'?Array.from({length:7},(_,i)=>addDays(perKey('week',day),i)):[day];
    document.body.dataset.calendar=calMode;
    return `<div class="rTitle"><div class="rNav">${[['day',tr('Día')],['week',tr('Semana')],['month',tr('Mes')]].map(([k,t])=>`<button data-calmode="${k}" aria-pressed="${k===calMode}">${t}</button>`).join('')}</div>
    ${calMode==='month'?'':tr`<div class="rNav"><button data-act="earlier" aria-label="Anterior">‹</button><button data-rdate="${now}">Hoy</button><button data-act="later" aria-label="Siguiente">›</button></div>`}</div>
    ${calMode==='week'?`<div class="rWeek">${dates.map(k=>tr`<button aria-pressed="${k===day}" data-rdate="${k}"><small>${fmt(date(k),{weekday:'short'})}</small><strong>${+k.slice(-2)}</strong><small>${on(k).length+evOn(k).length} en agenda</small></button>`).join('')}</div>`:''}`;
  }
  const campo=(t,id,l,v)=>`<label>${t}<select id="${id}">${options(l,v)}</select></label>`;
  const perfil=()=>`<div class="two">${campo(tr('Al abrir AV'),'rStart',tabs.slice(0,-1).map(t=>[t[0],labels(t)]),data().start)}${campo(tr('Divisa del registro'),'rUnit',unitList.map(x=>[x,x]),data().unit)}</div><p class="note">${tr('Cambiar de divisa muestra el registro de esa moneda sin convertir importes.')}</p>`;
  const luz=()=>campo(tr('Luz del paisaje'),'rMode',[['auto',tr('Automática')],['day',tr('Día')],['night',tr('Noche')]],data().mode);
  function preferences(){
    const r=data();
    return tr`<form id="rPreferences" class="rForm">
    <div class="rFull">${title(tr('Hábitos diarios'))}<p class="note">Cambia los ejemplos. Si dejas una línea vacía, se archiva el hábito y se conserva el historial.</p></div>
    ${r.habits.filter(h=>!h.archived).map((h,i)=>edit(tr`Hábito ${i+1}`,'habitName'+i,verHabito(h),'text','maxlength="48"')).join('')}
    ${edit(tr('Añadir hábito'),'newHabit','','text',`maxlength="48" placeholder="${esc(tr('Otro hábito'))}"`)}
    <div class="rFull">${title(tr('Salud'))}<p class="note">Las cifras de salud son ejemplos editables.</p></div>
    ${edit(tr('Agua · vasos al día'),'prefWater',r.water,'number','min="1" max="200" required')}
    ${edit(tr('Sueño · horas'),'prefSleep',r.sleep,'number','min=".1" max="24" step=".1" required')}
    ${edit(tr('Pasos diarios'),'prefSteps',r.steps,'number','min="1" max="999999" required')}
    ${edit(tr('Entrenamientos por semana'),'prefWork',r.workouts,'number','min="1" max="7" required')}
    <button class="go rFull">Guardar preferencias</button></form>`;
  }
  function render(){
    if(!ready)return;
    data();navigation();document.body.dataset.page=page;
    $('routeBody').innerHTML=({home,health,calendar,goals,finance:finances,vision,dots:yearDots,reset})[page]();
    if(page==='home'){habits();pulse();}
    if(page==='goals')drawPlan();
    if(page==='reset'){S.goals.forEach(syncYear);monthGoals();}
    if(page==='vision'&&tablero==='mural')Mural.pinta();
    $('grid').hidden=!['home','calendar','vision','goals'].includes(page)||page==='vision'&&tablero==='mural'||page==='home'&&!S.paneles;
    if(page==='vision'||page==='home')requestAnimationFrame(sizeBoard);
  }
  function refresh(){
    if(!ready)return;
    clearTimeout(timer);
    timer=setTimeout(()=>{
      if(page==='home')pulse();
      if(page==='goals')tickPlan();
      if(page==='reset')monthGoals();
      if(page==='calendar'&&calMode==='week')$('routeBody').innerHTML=calendar();
    },50);
  }
  function visit(id,k){
    if(!tabs.some(t=>t[0]===id)||id==='settings')return;
    if(document.body.classList.contains('sizing'))sizing(false);
    if($('bot').classList.contains('open'))openBot(false);
    document.body.classList.remove('showSide');
    if(vozEn)callaVoz();if(id==='vision')tablero=k||'mural';page=id;year=routeNow();healthDay=now;period=(id==='reset'&&k||now).slice(0,7);
    if(!editing&&(page==='calendar'||page==='home'))goTo(k||now);
    render();window.scrollTo(0,0);
  }
  function settings(t='ruta'){
    openBot(false);tab=t;paneMsg='';openSettings();
  }
  function remember(msg){
    if(save()){render();message(msg);}
  }
  function saveHealth(){
    const d=updateDay(healthDay);
    for(const [k,id] of [['water','rWater'],['steps','rSteps'],['sleep','rSleep']]){
      if($(id).value==='')delete d[k];else d[k]=Number($(id).value);
    }
    d.mood=$('rMood').value;d.workout=$('rWorkout').value.trim();
    remember(tr('Registro guardado'));
  }
  function saveSettings(){
    const r=data();
    Object.assign(r,{water:+$('prefWater').value,sleep:+$('prefSleep').value,steps:+$('prefSteps').value,workouts:+$('prefWork').value});
    r.habits.filter(h=>!h.archived).forEach((h,i)=>{const v=$('habitName'+i).value.trim(); if(!v)h.archived=true;else if(v!==verHabito(h))h.name=v;});
    const add=$('newHabit').value.trim();if(add)r.habits.push({name:add,id:uid()});
    if(save()){$('set').close();render();message(tr('Preferencias guardadas'));}
  }
  function submit(e){
    const id=e.target.id;
    if(id==='hoyForm'){const x=$('hoyX').value.trim();if(x){addTask(x,now);$('hoyX').value='';paint();pulse();}return $('hoyX').focus();}
    if(!['rPreferences','healthForm','cashForm','budgetForm','rReset','roadForm'].includes(id))return;
    e.preventDefault();
    const r=data();
    if(id==='rPreferences')return saveSettings();
    if(id==='healthForm')return saveHealth();
    if(id==='cashForm'){
      const cat=$('rCategory').value.trim();
      if(!cat)return message(tr('Escribe una categoría.'));
      const editingId=e.target.dataset.entry;
      if(editingId)r.entries=r.entries.filter(e=>e.id!==editingId);
      r.entries.unshift({id:editingId||uid(),date:$('rDate').value,unit:r.unit,category:cat,concept:$('rConcept').value.trim(),type:$('rType').value,value:toCents($('rAmount').value)});
      const entry=r.entries[0], log=dayLog(entry.date);
      if(entry.type==='out' && log.noSpend)log.noSpend=log.noSpend.filter(k=>k!==r.unit);
      return remember(editingId?tr('Movimiento actualizado'):tr('Movimiento registrado'));
    }
    if(id==='budgetForm'){
      entryMonth(period)[r.unit]={target:toCents($('rSaving').value),limit:toCents($('rBudget').value)};
      return remember(tr('Límites guardados'));
    }
    if(id==='roadForm'){
      r.years[year]={focus:$('rWish').value.trim(),steps:Array.from({length:4},(_,i)=>{
        const m=$('link'+i).value,plan=m&&m!=='*'?quarterGoals(m,year,i).at(-1)?.[0]:'';
        const text=$('quarter'+i).value.trim()||(plan||'').slice(0,95);return {text,done:(!!text||!!m)&&$('hit'+i).checked,...(m&&{m})};
      })};return remember(tr('Ruta guardada'));
    }
    if(id==='rReset'){
      const m=entryMonth(period);
      for(const k of ['wins','keep','letgo','priority'])m[k]=$('reset-'+k).value.trim();
      let added=false;
      if($('toMonth').checked && m.priority){
        const list=S.month[monthShift(period,1)] ||= [];
        if(!list.some(x=>norm(x[0])===norm(m.priority))){list.push([m.priority,0]);added=true;drawGoals();}
      }
      remember(added?tr('Revisión guardada y objetivo añadido'):tr('Revisión guardada'));
    }
  }
  function click(e){
    const b=e.target.closest('button');
    if(!b||!ready)return;
    const d=b.dataset;
    if(d.route)return visit(d.route);
    if(b.id==='settings'){document.body.classList.remove('showSide');return;}
    if(b.id==='sizes')return window.scrollTo(0,0);
    if(d.habit){
      const log=updateDay(now),done=log.done ||= [], i=done.indexOf(d.habit);
      if(i<0)done.push(d.habit);else done.splice(i,1);
      save();habits();return;
    }
    if(d.healthday){healthDay=d.healthday;render();window.scrollTo(0,0);return;}
    if(d.editentry){
      const x=data().entries.find(v=>v.id===d.editentry);if(!x)return;
      $('cashForm').dataset.entry=x.id;$('rType').value=x.type;$('rDate').value=x.date;
      $('rAmount').value=x.value/100;$('rCategory').value=x.category;$('rConcept').value=x.concept;
      $('cashForm').querySelector('button').textContent=tr('Guardar cambio');
      if(!$('cancelMoney'))$('cashForm').insertAdjacentHTML('beforeend',tr('<button type="button" class="soft" id="cancelMoney" data-act="cancelCash">Cancelar</button>'));
      $('rAmount').focus();return;
    }
    if(d.dropentry){
      const before=JSON.stringify(S);
      data().entries=data().entries.filter(x=>x.id!==d.dropentry);
      render();return removed(tr('Movimiento eliminado'),before);
    }
    if(d.lens){lens=d.lens;return render();}
    if(d.rdate){if(page!=='calendar')return visit('calendar',d.rdate);goTo(d.rdate);return render();}
    if(d.tablero)return visit('vision',d.tablero);
    if(d.calmode){calMode=d.calmode;return render();}
    if(d.rgoal!=null){S.sel=+d.rgoal;drawBoard();save();return visit('vision','metas');}
    if(b.id==='undo')return render();
    if(b.id==='gweek'&&page==='vision')return visit('goals');
    if(!d.act)return;
    switch(d.act){
      case 'menu': document.body.classList.toggle('showSide');return;
      case 'config':return settings();
      case 'perfil':document.body.classList.remove('showSide');return settings('yo');
      case 'sol':return S.goals.length?solOpen():abreMaestro();
      case 'paneles':if(document.body.classList.contains('sizing'))sizing(false);S.paneles=!S.paneles;save(true);render();if(S.paneles)$('grid').scrollIntoView({block:'start'});$('routeBody').querySelector('[data-act=paneles]').focus({preventScroll:true});return;
      case 'noSpend':{
        const r=data(),items=updateDay(now).noSpend ||= [];
        const i=items.indexOf(r.unit);if(i<0)items.push(r.unit);else items.splice(i,1);
        return remember(tr('Registro de hoy actualizado'));
      }
      case 'cancelCash':return render();
      case 'bring':{const before=JSON.stringify(S),to=monthShift(period,1);bringMonth(period,to);drawGoals();monthGoals();return removed(tr`Pasado a ${bajaFecha(monthName(to))}`,before);}
      case 'chart':return openChart(false);
      case 'maestro':return abreMaestro();
      case 'create':return startOnb(S.goals.length?'mas':'');
      case 'writeGoal':$('gt').focus();return;
      case 'light':data().mode=document.documentElement.dataset.light==='night'?'day':'night';save();appearance();if(page==='home')render();return;
      case 'drink':case 'undrink':
        if(!$('healthForm').reportValidity())return;
        $('rWater').value=Math.min(200,Math.max(0,+$('rWater').value+(d.act==='drink'?1:-1)));return saveHealth();
      case 'prev':case 'next':period=monthShift(period,d.act==='prev'?-1:1);break;
      case 'backYear':case 'nextYear':year=Math.max(1900,Math.min(2199,year+(d.act==='backYear'?-1:1)));break;
      case 'earlier':case 'later':goTo(addDays(day,(d.act==='earlier'?-1:1)*(calMode==='week'?7:1)));break;
    }
    render();
  }
  function init(){
    const r=data();ready=true;
    $('rLinks').innerHTML=tabs.slice(0,-1).map(([id])=>`<button id="nav-${id}" data-route="${id}"></button>`).join('');
    document.addEventListener('click',click);
    document.addEventListener('submit',submit);
    document.addEventListener('change',e=>{
      if(/^link\d$/.test(e.target.id))return hits();
      const campo={rStart:'start',rUnit:'unit',rMode:'mode'}[e.target.id];
      if(campo){data()[campo]=e.target.value;save(true);if(campo==='mode')appearance();if(campo!=='start')render();return;}
      if(e.target.dataset.hoy){const t=S.tasks.find(t=>t.id===e.target.dataset.hoy);if(t){setDone(t,!t.r&&t.d<now?t.d:now,e.target.checked);paint();pulse();}return;}
      if(e.target.dataset.rmonth!=null){const i=e.target.dataset.rmonth;setObj(S.month[period][+i],e.target.checked);paint();monthGoals();document.querySelector(`[data-rmonth="${i}"]`)?.focus();return;}
      if(e.target.id==='healthDate'&&e.target.checkValidity()){healthDay=e.target.value;render();}
    });
    document.addEventListener('keydown',e=>{if(e.key==='Escape')document.body.classList.remove('showSide');});
    $('set').addEventListener('close',()=>{navigation();if(page==='home')render();});
    $('focusNow').addEventListener('click',()=>{if(page!=='home'&&page!=='calendar')visit('home');});
    const start=tabs.slice(0,-1).some(t=>t[0]===r.start)?r.start:'home';
    visit(start);
    let stamp=now+clock().slice(0,2);
    setInterval(()=>{const next=now+clock().slice(0,2);if(next!==stamp){stamp=next;navigation();if(page==='home')render();}},30000);
  }
  return {init,preferences,perfil,luz,escribe,refresh,visit,render,hits,appearance};
})();
