/* GuestyLIVE · Resumen del cruce (compartido por index.html y cruce.html)
   Solo números: lo calcula cruce.html y lo guarda aquí (localStorage) y en resumen.json del repo. */
(function(){
  const KEY = 'guestylive_resumen';
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pct = (a, b) => b ? Math.round(a * 100 / b) + '%' : '—';
  const money = n => '$' + Math.round(n || 0).toLocaleString('es-MX');
  const MES = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
  const MESL = ['enero','febrero','marzo','abril','mayo','junio','julio','agosto','septiembre','octubre','noviembre','diciembre'];
  // Salas de ventas (2 primeras letras de SALES ROOM)
  const SALAS = {DW:'Dreams Natura', SM:'Secrets Maroma', SF:'Secrets Moxche', BE:'Breathless Riviera', BR:'Breathless', MJ:'Dreams Jade', DI:'Dreams Playa Mujeres', SV:'Secrets The Vine', TC:'Secrets Playa Blanca'};
  const mLabel = (k, long) => { if (/^\d{4}$/.test(k)) return 'Año ' + k; const [y, m] = k.split('-').map(Number); return (long ? MESL : MES)[m-1] + (long ? ' ' + y : ' ' + String(y).slice(2)) };
  const fecha = ts => new Date(ts).toLocaleString('es-MX', {day:'numeric', month:'short', hour:'numeric', minute:'2-digit'}).replace(/\./g,'');

  // Secciones plegables: el estado (abierta/cerrada) se recuerda en este dispositivo
  const FKEY = 'guestylive_plegado';
  let FOLD = {}; try{ FOLD = JSON.parse(localStorage.getItem(FKEY) || '{}') || {} }catch(e){}
  const isOpen = (k, d) => k in FOLD ? !!FOLD[k] : d;
  document.addEventListener('toggle', e => { const d = e.target; if (d && d.dataset && d.dataset.fold){ FOLD[d.dataset.fold] = d.open; try{ localStorage.setItem(FKEY, JSON.stringify(FOLD)) }catch(_){} } }, true);
  function fold(k, title, body, def, sub){
    return `<details class="fold${sub ? ' sub' : ''}" data-fold="${k}"${isOpen(k, def) ? ' open' : ''}><summary>${sub ? `<span class="sublbl">${title}</span>` : `<h3>${title}</h3>`}</summary><div class="foldbody">${body}</div></details>`;
  }
  // Convierte <section class="box"><h3>Título</h3>…</section> en plegable
  function box(k, html, def){
    const m = /^\s*<section class="box"><h3>([\s\S]*?)<\/h3>([\s\S]*)<\/section>\s*$/.exec(html || '');
    return m ? `<section class="box">${fold(k, m[1], m[2], def)}</section>` : (html || '');
  }
  function local(){ try{ return JSON.parse(localStorage.getItem(KEY) || 'null') }catch(e){ return null } }
  function save(s){ try{ localStorage.setItem(KEY, JSON.stringify(s)); return true }catch(e){ return false } }
  const newer = (a, b) => !a ? b : !b ? a : (b.gen > a.gen ? b : a);
  // Primero lo de este dispositivo; luego resumen.json del repo (si es más nuevo, gana y se guarda)
  function load(cb){
    const l = local(); if (l) cb(l, 'local');
    fetch('resumen.json?t=' + Date.now(), {cache:'no-store'}).then(r => r.ok ? r.json() : null).then(rm => {
      if (rm && rm.v && (!l || rm.gen > l.gen)){ save(rm); cb(rm, 'repo') }
    }).catch(() => {});
  }
  const months = s => Object.keys((s && s.meses) || {}).sort().reverse();

  // Año: suma de los meses de ese año (promedios de días y duración pesados por tours)
  function addObj(a, b){ for (const [k,v] of Object.entries(b || {})) a[k] = (a[k] || 0) + v; return a }
  function sumSide(list){
    const o = {tours:0, pend:0, ns:0, q:0, ct:0, ot:0, otc:{}, dir:0, lead:null, dur:null, abiertos:0, otro:0, despues:0, pendInv:0, wbd:0, wbdTour:0, wbdOtro:0, ventas:0, vol:0, canc:0, vcanc:0, pe:0, sala:{}, vst:{}, mot:{}, qpre:{}, ab:0};
    let lw = 0, ls = 0, dw = 0, ds = 0;
    for (const z of list){
      for (const k of ['tours','pend','ns','q','ct','ot','dir','abiertos','otro','despues','pendInv','wbd','wbdTour','wbdOtro','ventas','vol','canc','vcanc','pe','ab']) o[k] += z[k] || 0;
      for (const [k, v] of Object.entries(z.sala || {})) addObj(o.sala[k] || (o.sala[k] = {}), v);
      for (const k of ['otc','vst','mot','qpre']) addObj(o[k], z[k]);
      if (z.llam){ o.llam = o.llam || {n:0, a:0, w:0, res:{}}; o.llam.n += z.llam.n; o.llam.a += z.llam.a; o.llam.w += z.llam.w; addObj(o.llam.res, z.llam.res) }
      if (z.lead != null){ ls += z.lead * z.tours; lw += z.tours } if (z.dur != null){ ds += z.dur * z.tours; dw += z.tours }
    }
    o.lead = lw ? +(ls / lw).toFixed(1) : null; o.dur = dw ? Math.round(ds / dw) : null;
    return o;
  }
  function year(s, y){
    const ks = Object.keys(s.meses).filter(k => k.startsWith(y + '-'));
    return {yo: sumSide(ks.map(k => s.meses[k].yo)), resto: sumSide(ks.map(k => s.meses[k].resto)), crm: ks.every(k => s.meses[k].crm !== false), n: ks.length};
  }
  function asis(y){ return y.q + y.ct + y.ot }
  function done(y){ return y.tours - y.pend }

  // Llamadas: el registro de este dispositivo (en vivo) gana si tiene más que lo publicado
  function liveCalls(calls){
    const M = {};
    for (const c of calls || []){ const k = String(c.day || '').slice(0,7); if (!k) continue; const L = M[k] || (M[k] = {n:0, a:0, w:0, res:{}}); L.n++; if (c.ans === 'si') L.a++; if (c.res){ L.res[c.res] = (L.res[c.res] || 0) + 1; if (c.res === 'WBD') L.w++ } }
    return M;
  }
  function html(s, sel, opt = {}){
    if (s && s.meses && opt.calls && opt.calls.length){
      const live = liveCalls(opt.calls); s = {...s, meses:{...s.meses}};
      for (const [k, L] of Object.entries(live)){
        const m = s.meses[k]; if (!m) continue;
        if (!m.yo.llam || L.n > m.yo.llam.n) s.meses[k] = {...m, yo:{...m.yo, llam:L}};
      }
    }
    const link = opt.link !== false;
    const btn = link ? `<a class="btn soft sm" href="cruce.html" style="text-decoration:none">Procesar reportes</a>` : '';
    if (!s || !s.meses || !Object.keys(s.meses).length) return `<section class="box res"><h3>Resumen del mes</h3>
      <p class="hint">Todavía no hay cruce. Carga tus reportes (llegadas, R53, hosteo y dashboard) y aquí verás tus números del mes.</p>
      <div class="blactions">${btn}</div></section>`;
    const ms = months(s), yrs = [...new Set(ms.map(k => k.slice(0,4)))];
    if (!sel || !(s.meses[sel] || yrs.includes(sel))) sel = ms[0];
    const isY = /^\d{4}$/.test(sel), M = isY ? year(s, sel) : s.meses[sel], y = M.yo, r = M.resto, A = asis(y), D = done(y), rA = asis(r), rD = done(r);
    const chips = yrs.map(k => `<button class="dchip" type="button" data-resm="${k}" aria-pressed="${k===sel}"><small>${year(s, k).n} meses</small>Año<small>${k}</small></button>`).join('') + ms.slice(0, 12).map(k => `<button class="dchip" type="button" data-resm="${k}" aria-pressed="${k===sel}"><small>${k.slice(0,4)}</small>${esc(mLabel(k).split(' ')[0])}<small>${s.meses[k].yo.tours} tours</small></button>`).join('');
    const fr = (l, n, sub, cls='') => `<div class="fr ${cls}"><span>${l}</span><b>${n}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
    const sinCerrar = y.abiertos, hasCRM = M.crm !== false;   // sin llegadas del CRM de ese mes no se sabe cuántos abordaste
    const abN = hasCRM ? y.ab : '—', cierre = hasCRM ? pct(y.tours, y.ab) : '—';
    const funnel = `<div class="funl">
        ${fr('Abordados', abN, hasCRM ? `${sinCerrar} sin cerrar (OPEN ${esc(s.me)})${y.otro + y.pendInv ? ` + ${y.otro + y.pendInv} con INV después` : ''} + ${y.tours} tours` : 'Falta el CRM de llegadas de ese mes para saber a cuántos abordaste')}
        ${fr('Tours (firmas)', y.tours, `${y.dir} DIR · ${y.tours - y.dir} agendados${y.lead != null ? ` · invitas ${y.lead} día${y.lead===1?'':'s'} antes en promedio` : ''}`)}
        ${fr('Asistieron', A, `${y.q} Q · ${y.ct} CT · ${y.ns} NS${y.ot ? ` · ${y.ot} otros (${esc(Object.entries(y.otc).map(([k,v]) => k + ' ' + v).join(', '))})` : ''}${y.pend ? ` · ${y.pend} pendiente${y.pend===1?'':'s'} (tour hoy o después)` : ''}`)}
        ${fr('Ventas', y.ventas, [y.ventas ? money(y.vol) : '', y.canc ? `${y.canc} cancelada${y.canc===1?'':'s'} (${money(y.vcanc)})` : '', y.pe ? `${y.pe} pendiente${y.pe===1?'':'s'}` : ''].filter(Boolean).join(' · '))}
        ${(() => { const L = y.llam, crm = hasCRM && y.wbd ? `${y.wbd} con nota WBD ${esc(s.me)} en el CRM${y.wbdTour ? ` (${y.wbdTour} terminaron en tour contigo)` : ''}` : '';
          if (L && L.n) return fr('Llamadas', L.n, `${L.a} contestaron (${pct(L.a, L.n)}) · ${L.w} WBD${L.a ? ` (${pct(L.w, L.a)} de contestadas)` : ''}${crm ? ' · ' + crm : ''} · no cuentan como abordados`, 'sub');
          return hasCRM && y.wbd ? fr('Llamadas WBD', y.wbd, `${crm} · tu registro de llamadas de GuestyLIVE no tiene ese mes`, 'sub') : '' })()}
        ${fr('Lo cerró otro', y.otro, `de tus OPEN que después tuvieron INV${y.despues ? ` · ${y.despues} los cerraste tú después` : ''}${y.pendInv ? ` · ${y.pendInv} con tour pendiente` : ''}`, 'sub')}
      </div>`;
    const row = (l, a, b) => `<tr><td>${l}</td><td><b>${a}</b></td><td>${b}</td></tr>`;
    const cmp = `<div style="overflow-x:auto"><table class="htable"><thead><tr><th></th><th>Tú</th><th>Resto ${esc((s.locs || []).join(', ') || 'hotel')}</th></tr></thead><tbody>
        ${row('Tours', y.tours, r.tours || '—')}
        ${row('Asistencia', pct(A, D), pct(rA, rD))}
        ${row('Q de los que llegan', pct(y.q, A), pct(r.q, rA))}
        ${row('CT de los que llegan', pct(y.ct, A), pct(r.ct, rA))}
        ${row('DIR', pct(y.dir, y.tours), pct(r.dir, r.tours))}
        ${row('Días de anticipación', y.lead ?? '—', r.lead ?? '—')}
        ${row('Duración presentación', y.dur ? y.dur + ' min' : '—', r.dur ? r.dur + ' min' : '—')}
      </tbody></table></div>`;
    const sl = Object.entries(y.sala || {}).sort((a,b) => b[1].t - a[1].t);
    const salas = sl.length ? `<div style="overflow-x:auto"><table class="htable"><thead><tr><th>Sala</th><th>Tours</th><th>Asist.</th><th>Q</th><th>CT</th><th>Ventas</th></tr></thead><tbody>
        ${sl.map(([k,v]) => `<tr><td>${esc(SALAS[k] || k)}${SALAS[k] ? ` <small>${esc(k)}</small>` : ''}</td><td>${v.t}</td><td>${v.a}</td><td>${v.q}</td><td>${v.ct}</td><td>${v.v}${v.v ? ` <small>${money(v.vol)}</small>` : ''}</td></tr>`).join('')}
      </tbody></table></div>` : '';
    const mot = Object.entries(y.mot).sort((a,b) => b[1]-a[1]);
    const qp = Object.entries(y.qpre).sort((a,b) => b[1]-a[1]);
    const why = sinCerrar ? `<div class="chiprow wrap">${mot.length ? mot.map(([k,v]) => `<span class="chip">${esc(k)} ${v}</span>`).join('') : '<span class="chip">Sin código</span>'}</div>
      <div class="hint">Q.PRE: ${qp.map(([k,v]) => `${esc(k || 'vacío')} ${v}`).join(' · ')}</div>` : '';
    // Dashboard de todos: el del mes si lo cargaste; si no, el del año
    const dk = s.dash && (s.dash[sel] ? sel : s.dash[sel.slice(0,4)] ? sel.slice(0,4) : null);   // en "Año" usa el dashboard anual
    let dash = '';
    if (dk){
      const d = s.dash[dk], Y = d.yo, R = d.resto;
      dash = Y ? `<div style="overflow-x:auto"><table class="htable"><thead><tr><th></th><th>Tú</th><th>Resto (${R.n})</th></tr></thead><tbody>
        ${row('Tours', Y.bo + ` <small>${Y.rank}.º de ${d.n}</small>`, R.bo)}
        ${row('Asistencia', pct(Y.bo - Y.ns, Y.bo), pct(R.bo - R.ns, R.bo))}
        ${row('Ventas', Y.s, R.s)}
        ${row('Volumen', money(Y.v), money(R.v))}
        ${row('Regalos por tour', money(Y.bo ? Y.g$ / Y.bo : 0), money(R.bo ? R.g$ / R.bo : 0))}
        ${row('Regalos por Q', money(Y.q ? Y.g$ / Y.q : 0), money(R.q ? R.g$ / R.q : 0))}
        ${Y.vca || R.vca ? row('Cancelado', money(Y.vca), money(R.vca)) : ''}
      </tbody></table></div>` : `<p class="hint">El dashboard ${esc(mLabel(dk, true))} no trae a ${esc(s.code)}.</p>`;
    }
    const tr = ms.slice(0, 12).map(k => { const z = s.meses[k].yo, a = asis(z), dn = done(z), c = s.meses[k].crm !== false;
      return `<tr><td style="white-space:nowrap">${esc(mLabel(k))}</td><td>${c ? z.ab : '—'}</td><td>${z.tours}</td><td>${pct(a, dn)}</td><td>${z.q}</td><td>${z.ct}</td><td>${z.ventas}</td></tr>` }).join('');
    const trend = ms.length > 1 ? `<div style="overflow-x:auto"><table class="htable"><thead><tr><th>Mes</th><th>Abord.</th><th>Tours</th><th>Asist.</th><th>Q</th><th>CT</th><th>Ventas</th></tr></thead><tbody>${tr}</tbody></table></div>` : '';
    const title = isY ? 'Resumen del año · ' + esc(sel) : 'Resumen del mes · ' + esc(mLabel(sel, true));
    const inner = `<div class="dates"><div class="daterow">${chips}</div></div>
      <div class="cstats">
        <div class="cstat"><b>${abN}</b><span>Abordados</span></div>
        <div class="cstat ok"><b>${y.tours}</b><span>Tours</span></div>
        <div class="cstat ok"><b>${cierre}</b><span>Cierre</span></div>
      </div>
      ${funnel}
      ${fold('res-cmp', `Tú contra el resto ${esc((s.locs || []).join(', ') || 'del hotel')}`, cmp, false, true)}
      ${salas ? fold('res-sala', 'Por sala de ventas', salas, false, true) : ''}
      ${why ? fold('res-why', `Por qué no cerraste (${sinCerrar})`, why, false, true) : ''}
      ${dash ? fold('res-eq', `Contra el equipo · dashboard ${esc(mLabel(dk, true))}`, dash, false, true) : ''}
      ${trend ? fold('res-trend', 'Tendencia por mes', trend, false, true) : ''}
      <div class="hint">Cruce del ${esc(fecha(s.gen))} · los tours de ese día en adelante cuentan como pendientes.</div>
      <div class="blactions">${btn}</div>`;
    return `<section class="box res">${fold('res', title, inner, true)}</section>`;
  }
  window.GLResumen = {KEY, load, local, save, newer, html, months, mLabel, fold, box};
})();
