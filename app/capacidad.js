'use strict';

// Minutos locales. El final de cada intervalo queda libre para el siguiente.
function dayGaps(from, to, occupied) {
  const gaps = [];
  let at = from;
  for (const [start, end] of [...occupied].sort((a,b) => a[0] - b[0])) {
    if (at >= to || start >= to) break;
    if (end <= at || end <= start) continue;
    if (start > at) gaps.push([at, start]);
    at = end;
  }
  if (at < to) gaps.push([at, to]);
  return gaps;
}

function taskMinutes(t) { return t.duration || t.g?.min || 45; }

// Conservamos también la cita remota si una tarea vinculada se ha movido.
// dayGaps une las reservas duplicadas. Al retomar una tarea se excluye su propio bloque.
function busyIntervals(k, from, to, current = null) {
  const blocks = [];
  function add(a, b) {
    if (a < to && b > from && b > a) blocks.push([Math.max(a, from), Math.min(b, to)]);
  }
  for (const d of [addDays(k, -1), k]) {
    for (const t of on(d)) {
      if (!t.h || t.done.includes(d) || (d === k && t === current)) continue;
      const start = mins(t.h) - (d === k ? 0 : 1440);
      add(start, start + taskMinutes(t));
    }
  }
  for (const e of events) {
    if (e.d > k || e.e < k || e.all || !e.h || e.transparent) continue;
    if (current?.g && eventKey(e) === eventKey(current.g) && e.d === k && e.h === current.h) continue;
    const start = e.d < k ? 0 : mins(e.h);
    const finish = new Date(e.f);
    // El fin de Google es exclusivo. Una cita hasta medianoche ocupa todo el último minuto.
    const end = e.e > k ? 1440 : Number.isFinite(+finish)
      ? key(finish) > k ? 1440 : finish.getHours() * 60 + finish.getMinutes() + Number(!!(finish.getSeconds() || finish.getMilliseconds()))
      : (e.d < k ? -1440 : 0) + mins(e.h) + (e.min || 60);
    add(start, end);
  }
  return blocks.sort((a,b) => a[0] - b[0]);
}

if (typeof module !== 'undefined') module.exports = { dayGaps };
