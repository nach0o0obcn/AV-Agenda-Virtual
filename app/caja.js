'use strict';
// Cifrado de los datos: primero se guarda la clave de recuperación y después se cifra. Si el ordenador pierde la llave, aquí se pide esa clave en lugar de empezar de cero.
const CX = { clave: '', fuera: false }; // la clave solo está aquí mientras se enseña
const SIN = () => tr('Están guardados sin cifrar, igual que las copias. Si los cifro, solo se abrirán con tu usuario de este ordenador.');
const ofreceCifrar = () => conf.caja?.modo === 'no' && conf.caja.puede && !S.sinCifrar && DIA.oferta !== now && (S.goals.length || S.tasks.length) ? tr`<div class="aten"><p><b>¿Cifro tus datos?</b> ${SIN()}</p><button class="soft" id="cx-si">Cifrar mis datos</button><button class="txt" id="cx-no">No, gracias</button></div>` : '';
const pideClave = async op => { const s = await api.box(op); if ($('set').open) CX.clave = s; }; // si se cierra Ajustes mientras llega, no se queda guardada
const claveHtml = () => `<output class="clave" dir="ltr">${esc(CX.clave)}</output><button class="soft" id="cx-copia">${tr('Copiar')}</button>`;
function cajaPane() {
  const c = conf.caja || {};
  if (c.modo === 'si') return tr`<p class="okk">Tus datos están cifrados en este ordenador.</p>${CX.clave ? claveHtml() : ''}<div class="row" style="margin:0">${CX.clave ? '' : tr('<button class="soft" id="cx-ver">Ver mi clave de recuperación</button>')}<button class="txt" id="cx-fuera">${CX.fuera ? tr('Sí, hazlo') : tr('Dejar de cifrar')}</button></div>`;
  if (!c.puede) return tr('<p class="note">Este ordenador no permite guardar claves de forma segura.</p>');
  if (!CX.clave) return tr`<p>${SIN()}</p><button class="go" id="cx-nueva">Cifrar mis datos</button>`;
  return tr`<p>Esta es tu clave de recuperación. La necesitarás si cambias de ordenador, reinstalas el sistema o pierdes tu contraseña de usuario.</p>${claveHtml()}<label class="chk"><input type="checkbox" id="cx-ok"><span>La he guardado fuera de este ordenador. Sin ella, nadie podrá recuperar mis datos.</span></label><button class="go" id="cx-cifra" disabled>Cifrar mis datos</button>`;
}
function cerrada() { // los datos están, pero falta la llave
  const o = $('onb'); o.hidden = false; for (const e of document.body.children) if (e !== o) e.inert = true; // detrás no hay agenda: nada se puede pulsar ni alcanzar con el teclado
  for (const t of ['click', 'input', 'change', 'keydown', 'submit']) o.addEventListener(t, e => e.stopPropagation()); // el resto de la aplicación espera una agenda abierta
  o.innerHTML = tr`<form class="card" id="cxf"><div class="brand"><span class="monogram">AV</span> ${'Agenda Virtual'}</div><h2>Tus datos están cerrados</h2><p>Este ordenador no tiene la llave. Escribe tu clave de recuperación y todo volverá a estar aquí.</p><label>Clave de recuperación<input type="text" id="cx-clave" dir="ltr" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="60" placeholder="${'XXXX-XXXX-XXXX-XXXX-XXXX-XXXX-XXXX'}"></label><p class="err" id="cx-err" role="alert"></p><div class="row" style="margin:0"><button class="go">Abrir mis datos</button><button type="button" class="soft" id="cx-otra">Probar otra vez</button><button type="button" class="txt" id="cx-sin">Empezar sin estos datos</button></div></form>`;
  $('cxf').onsubmit = e => { e.preventDefault(); abreCaja(e.target.querySelector('.go'), 'entra', $('cx-clave').value); }; $('cx-otra').onclick = e => abreCaja(e.target, 'reintenta');
  $('cx-sin').onclick = ({ target: b }) => { if (b.dataset.sure) return abreCaja(b, 'aparta'); b.dataset.sure = 1; $('cx-err').textContent = tr('No se borran: los guardo juntos en otra carpeta. Pulsa otra vez para confirmar.'); };
  $('cx-clave').focus();
}
const abreCaja = (b, op, v) => { b.disabled = true; $('cx-err').textContent = ''; api.box(op, v).then(() => api.reload(), x => { b.disabled = false; $('cx-err').textContent = x.message; }); };
document.addEventListener('change', e => { if (e.target.id === 'cx-ok') $('cx-cifra').disabled = !e.target.checked; });
document.addEventListener('click', e => {
  const b = e.target.closest('button'), id = b?.id; if (!id?.startsWith('cx-')) return;
  if (id === 'cx-si') { $('dia').close(); tab = 'datos'; openSettings(); } else if (id === 'cx-no') { S.sinCifrar = true; save(true); drawDia(true); $('diaok')?.focus(); }
  else if (id === 'cx-nueva') doing(b, () => pideClave('crea')); else if (id === 'cx-ver') doing(b, () => pideClave('ver'));
  else if (id === 'cx-copia') api.copyText(CX.clave).then(() => { b.textContent = tr('Copiar') + ' ✓'; });
  else if (id === 'cx-cifra') doing(b, async () => { if (save(true) === false) return; await api.box('cifra'); CX.clave = ''; });
  else if (id === 'cx-fuera') { if (!CX.fuera) { CX.fuera = true; drawPane(); $('cx-fuera').focus(); } else doing(b, async () => { CX.fuera = false; await api.box('descifra'); CX.clave = ''; }); }
});
$('set').addEventListener('close', () => { Object.assign(CX, { clave: '', fuera: false }); });
