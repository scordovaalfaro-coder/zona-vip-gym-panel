// ==========================================================
//  admin.js — Sistema interno ZONA VIP GYM
// ==========================================================

(async function() {
  const user = await requireSession();
  if (!user) return;
  initAdmin();
})();

function initAdmin() {
  setupAdminNav();
  renderDashboard();
  renderClases();
  renderMatriculas();
  renderFinanzas();
  renderExtras();
}

function setupAdminNav() {
  document.querySelectorAll('.sidebar__nav a').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      switchTab(link.dataset.tab);
    });
  });
}

function switchTab(name) {
  document.querySelectorAll('.admin-section').forEach(s => s.hidden = (s.id !== `tab-${name}`));
  document.querySelectorAll('.sidebar__nav a').forEach(l => l.classList.toggle('is-active', l.dataset.tab === name));
}

// ============ DASHBOARD ============
async function renderDashboard() {
  let clases = [], matriculas = [], extras = [];
  try {
    [clases, matriculas, extras] = await Promise.all([
      api.getClasses(), api.getMemberships(), api.getExtras()
    ]);
  } catch (e) {}
  if (!Array.isArray(clases)) clases = [];
  if (!Array.isArray(matriculas)) matriculas = [];
  if (!Array.isArray(extras)) extras = [];

  const activos = matriculas.filter(m => m.estado === 'activa').length;
  const vencidos = matriculas.filter(m => m.estado === 'vencida').length;

  const el = (id) => document.getElementById(id);
  if (el('kpi-usuarios')) el('kpi-usuarios').textContent = activos;
  if (el('kpi-clases')) el('kpi-clases').textContent = clases.length;

  // KPI de "Reservas hoy" lo reemplazamos por "Vencidos"
  const reservasKpi = el('kpi-reservas');
  if (reservasKpi) {
    reservasKpi.textContent = vencidos;
    const parent = reservasKpi.closest('.stat-card');
    if (parent) {
      const lbl = parent.querySelector('.stat-card__label');
      if (lbl) lbl.textContent = 'Socios vencidos';
    }
  }

  // Calcular ingresos del mes
  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const totalMat = matriculas.filter(m => m.fecha_pago >= inicioMes).reduce((s, m) => s + m.monto, 0);
  const totalExtras = extras.filter(e => e.fecha >= inicioMes).reduce((s, e) => s + e.monto, 0);
  const total = totalMat + totalExtras;
  if (el('kpi-ingresos')) el('kpi-ingresos').textContent = 'S/ ' + Math.round(total).toLocaleString('es-PE');

  // Dashboard mini-tabla: últimas matrículas (en lugar de reservas)
  const dashBody = el('dash-reservas-body');
  if (dashBody) {
    const recent = [...matriculas].sort((a, b) => b.id - a.id).slice(0, 6);
    if (recent.length === 0) {
      dashBody.innerHTML = '<tr><td colspan="8" style="text-align:center;color:var(--gray-mid);padding:2rem;">Sin matrículas registradas todavía</td></tr>';
    } else {
      dashBody.innerHTML = recent.map(m => `
        <tr>
          <td><strong>${m.id}</strong></td>
          <td>${m.nombre}</td>
          <td>${m.concepto}</td>
          <td>${m.metodo}</td>
          <td>${formatDate(m.fecha_pago)}</td>
          <td>${formatDate(m.fecha_vence)}</td>
          <td><strong>S/ ${formatPrice(m.monto)}</strong></td>
          <td><span class="tag ${tagClass(m.estado)}">${m.estado}</span></td>
        </tr>
      `).join('');
    }
  }

  // Conceptos más comunes
  const conceptoCount = {};
  matriculas.forEach(m => { conceptoCount[m.concepto] = (conceptoCount[m.concepto] || 0) + 1; });
  const sortedConceptos = Object.entries(conceptoCount).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const max = sortedConceptos[0]?.[1] || 1;
  const planesEl = el('planes-chart');
  if (planesEl) {
    planesEl.innerHTML = sortedConceptos.length === 0
      ? '<p style="color:var(--gray-mid);padding:1rem;">Sin datos aún</p>'
      : sortedConceptos.map(([c, cnt]) => `
          <div style="margin-bottom:1rem;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
              <strong>${c}</strong>
              <span style="color:var(--gray-mid);">${cnt} socio(s)</span>
            </div>
            <div style="height:10px;background:var(--gray-soft);border-radius:6px;overflow:hidden;">
              <div style="width:${(cnt/max)*100}%;height:100%;background:var(--orange);"></div>
            </div>
          </div>
        `).join('');
  }

  // Clases con más reservas: en uso interno mostramos categorías de extras más vendidas
  const extrasCats = {};
  extras.filter(e => e.fecha >= inicioMes).forEach(e => {
    extrasCats[e.categoria] = (extrasCats[e.categoria] || 0) + e.monto;
  });
  const sortedExtras = Object.entries(extrasCats).sort((a, b) => b[1] - a[1]).slice(0, 5);
  const maxE = sortedExtras[0]?.[1] || 1;
  const clasesEl = el('clases-chart');
  if (clasesEl) {
    clasesEl.innerHTML = sortedExtras.length === 0
      ? '<p style="color:var(--gray-mid);padding:1rem;">Sin ventas extras este mes</p>'
      : sortedExtras.map(([cat, total]) => `
          <div style="margin-bottom:1rem;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
              <strong>${cat}</strong>
              <span style="color:var(--gray-mid);">S/ ${Math.round(total).toLocaleString('es-PE')}</span>
            </div>
            <div style="height:10px;background:var(--gray-soft);border-radius:6px;overflow:hidden;">
              <div style="width:${(total/maxE)*100}%;height:100%;background:var(--gray-dark);"></div>
            </div>
          </div>
        `).join('');
  }
}

// ============ CLASES ============
async function renderClases() {
  let clases = [];
  try { clases = await api.getClasses(); } catch (e) {}
  if (!Array.isArray(clases)) clases = [];
  const body = document.getElementById('clases-body');
  if (!body) return;
  body.innerHTML = clases.length === 0
    ? '<tr><td colspan="8" style="text-align:center;color:var(--gray-mid);padding:2rem;">No hay clases. Crea la primera.</td></tr>'
    : clases.map(c => `
        <tr>
          <td><strong>${c.id}</strong></td>
          <td><strong>${c.titulo}</strong></td>
          <td>${c.instructor}</td>
          <td>${formatDate(c.fecha)}</td>
          <td>${c.hora}</td>
          <td>${c.capacidad}</td>
          <td><strong>S/ ${formatPrice(c.precio)}</strong></td>
          <td><button class="link-orange" style="color:var(--red);" data-del-clase="${c.id}">Eliminar</button></td>
        </tr>
      `).join('');

  body.querySelectorAll('[data-del-clase]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('¿Eliminar esta clase?')) return;
      const r = await api.deleteClass(parseInt(btn.dataset.delClase));
      if (r.error) { showToast(r.error, 'error'); return; }
      showToast('Clase eliminada');
      renderClases(); renderDashboard();
    });
  });
}

// ============ MATRÍCULAS ============
async function renderMatriculas(filtroTexto = '', filtroEstado = 'todos') {
  let matriculas = [];
  try { matriculas = await api.getMemberships(); } catch (e) {}
  if (!Array.isArray(matriculas)) matriculas = [];

  const hoy = new Date().toISOString().split('T')[0];
  const en7 = new Date(); en7.setDate(en7.getDate() + 7);
  const en7Str = en7.toISOString().split('T')[0];

  const activos = matriculas.filter(m => m.estado === 'activa');
  const vencidos = matriculas.filter(m => m.estado === 'vencida');
  const prontos = activos.filter(m => m.fecha_vence <= en7Str);
  const setVal = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  setVal('mat-activos', activos.length);
  setVal('mat-vencidos', vencidos.length);
  setVal('mat-pronto', prontos.length);

  let filtered = matriculas;
  if (filtroTexto) {
    const q = filtroTexto.toLowerCase();
    filtered = filtered.filter(m =>
      m.nombre.toLowerCase().includes(q) ||
      (m.dni || '').includes(q) ||
      (m.telefono || '').includes(q)
    );
  }
  if (filtroEstado === 'activa') filtered = filtered.filter(m => m.estado === 'activa');
  else if (filtroEstado === 'vencida') filtered = filtered.filter(m => m.estado === 'vencida');
  else if (filtroEstado === 'pronto') filtered = filtered.filter(m => m.estado === 'activa' && m.fecha_vence <= en7Str);

  const body = document.getElementById('matriculas-body');
  if (!body) return;
  if (filtered.length === 0) {
    body.innerHTML = '<tr><td colspan="9" style="text-align:center;color:var(--gray-mid);padding:2rem;">Sin matrículas. Registra el primer pago.</td></tr>';
    return;
  }

  body.innerHTML = filtered.map(m => {
    const proximo = m.estado === 'activa' && m.fecha_vence <= en7Str;
    const estadoColor = m.estado === 'activa' ? (proximo ? 'tag-orange' : 'tag-green') : 'tag-red';
    const estadoTxt = m.estado === 'activa' ? (proximo ? 'Vence pronto' : 'Activa') : 'Vencida';
    const diasRestantes = Math.ceil((new Date(m.fecha_vence) - new Date(hoy)) / 86400000);
    const diasTxt = m.estado === 'activa'
      ? (diasRestantes <= 0 ? '<small style="color:var(--red);">hoy</small>' : `<small style="color:var(--gray-mid);">en ${diasRestantes}d</small>`)
      : `<small style="color:var(--red);">hace ${Math.abs(diasRestantes)}d</small>`;
    const safeName = String(m.nombre).replace(/"/g, '&quot;');
    return `
      <tr>
        <td><strong>${m.nombre}</strong>${m.dni ? `<br><small style="color:var(--gray-mid);">DNI ${m.dni}</small>` : ''}</td>
        <td>${m.telefono || '—'}</td>
        <td>${m.concepto}</td>
        <td><strong>S/ ${formatPrice(m.monto)}</strong></td>
        <td><span class="tag">${m.metodo}</span></td>
        <td>${formatDate(m.fecha_pago)}</td>
        <td>${formatDate(m.fecha_vence)} ${diasTxt}</td>
        <td><span class="tag ${estadoColor}">${estadoTxt}</span></td>
        <td>
          <button class="link-orange" data-action="renovar" data-id="${m.id}" data-nombre="${safeName}">Renovar</button> ·
          <button class="link-orange" style="color:var(--red);" data-action="eliminar-matricula" data-id="${m.id}">Borrar</button>
        </td>
      </tr>
    `;
  }).join('');

  body.querySelectorAll('[data-action]').forEach(btn => {
    btn.addEventListener('click', function() {
      const action = this.dataset.action;
      const id = parseInt(this.dataset.id);
      if (action === 'renovar') abrirRenovar(id, this.dataset.nombre);
      else if (action === 'eliminar-matricula') eliminarMatricula(id);
    });
  });
}

const searchMat = document.getElementById('search-matriculas');
const filterEst = document.getElementById('filter-estado');
if (searchMat) searchMat.addEventListener('input', e => renderMatriculas(e.target.value, filterEst.value));
if (filterEst) filterEst.addEventListener('change', e => renderMatriculas(searchMat.value, e.target.value));

function openModalNuevaMatricula() {
  const m = document.getElementById('modal-matricula');
  if (!m) return;
  const hoy = new Date().toISOString().split('T')[0];
  const en30 = new Date(); en30.setDate(en30.getDate() + 30);
  m.querySelector('[name=fecha_pago]').value = hoy;
  m.querySelector('[name=fecha_vence]').value = en30.toISOString().split('T')[0];
  m.hidden = false;
}

function autocompletarMonto(concepto) {
  const form = document.getElementById('form-nueva-matricula');
  const map = {
    'Matrícula mensual': [80, 30], 'Matrícula quincenal': [50, 15],
    'Matrícula semanal': [25, 7], 'Pase EX LOCAL': [15, 1]
  };
  if (map[concepto]) {
    form.querySelector('[name=monto]').value = map[concepto][0];
    const v = new Date(); v.setDate(v.getDate() + map[concepto][1]);
    form.querySelector('[name=fecha_vence]').value = v.toISOString().split('T')[0];
  }
}

const formMat = document.getElementById('form-nueva-matricula');
if (formMat) {
  formMat.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd);
    const res = await api.createMembership(data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast(`Pago de ${data.nombre} registrado · S/ ${data.monto}`);
    closeModal('modal-matricula');
    e.target.reset();
    renderMatriculas(); renderFinanzas(); renderDashboard();
  });
}

function abrirRenovar(id, nombre) {
  if (!id || !nombre) { showToast('Faltan datos del socio', 'error'); return; }
  document.getElementById('renovar-nombre').textContent = nombre;
  const form = document.getElementById('form-renovar');
  form.querySelector('[name=id]').value = id;
  form.querySelector('[name=dias]').value = '30';
  form.querySelector('[name=monto]').value = '80';
  document.getElementById('modal-renovar').hidden = false;
}

function renovarMontoAuto(dias) {
  const map = { '7': 25, '15': 50, '30': 80 };
  document.getElementById('form-renovar').querySelector('[name=monto]').value = map[dias] || 80;
}

const formRen = document.getElementById('form-renovar');
if (formRen) {
  formRen.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const id = fd.get('id');
    const res = await api.renewMembership(id, {
      dias: parseInt(fd.get('dias')),
      monto: parseFloat(fd.get('monto')),
      metodo: fd.get('metodo')
    });
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast('Membresía renovada hasta ' + res.nuevoVence);
    closeModal('modal-renovar');
    renderMatriculas(); renderFinanzas(); renderDashboard();
  });
}

async function eliminarMatricula(id) {
  if (!confirm('¿Eliminar este registro?')) return;
  const res = await api.deleteMembership(id);
  if (res.error) { showToast(res.error, 'error'); return; }
  showToast('Eliminado');
  renderMatriculas(); renderFinanzas(); renderDashboard();
}

// ============ FINANZAS ============
async function renderFinanzas() {
  let f = null;
  try { f = await api.getFinanzas(); } catch (e) {}
  if (!f || !f.mes) return;

  const setVal = (id, valor, cnt) => {
    const el = document.getElementById(id);
    if (el) el.textContent = 'S/ ' + Math.round(valor).toLocaleString('es-PE');
    if (cnt !== undefined) {
      const c = document.getElementById(id + '-cnt');
      if (c) c.textContent = `${cnt} venta${cnt === 1 ? '' : 's'}`;
    }
  };
  setVal('fin-hoy', f.hoy.total, f.hoy.cantidad);
  setVal('fin-semana', f.semana.total, f.semana.cantidad);
  setVal('fin-quincena', f.quincena.total, f.quincena.cantidad);
  setVal('fin-mes', f.mes.total, f.mes.cantidad);
  setVal('fin-anio', f.anio.total, f.anio.cantidad);

  const mat = f.mes.matriculas.total;
  const extras = (f.mes.extras && f.mes.extras.total) || 0;
  const total = mat + extras || 1;

  const setText = (id, val) => { const e = document.getElementById(id); if (e) e.textContent = val; };
  const setStyle = (id, prop, val) => { const e = document.getElementById(id); if (e) e.style[prop] = val; };
  setText('desg-matriculas', 'S/ ' + Math.round(mat).toLocaleString('es-PE'));
  setText('desg-online', 'S/ ' + Math.round(extras).toLocaleString('es-PE'));
  setStyle('desg-mat-bar', 'width', ((mat / total) * 100) + '%');
  setStyle('desg-on-bar', 'width', ((extras / total) * 100) + '%');
  setText('desg-mat-cnt', `${f.mes.matriculas.cantidad} pago(s) registrados`);
  setText('desg-on-cnt', `${(f.mes.extras && f.mes.extras.cantidad) || 0} venta(s) extras`);
  setText('desg-total', 'S/ ' + Math.round(mat + extras).toLocaleString('es-PE'));

  // Renombro etiquetas (era "Reservas online")
  document.querySelectorAll('#tab-finanzas strong').forEach(s => {
    if (s.textContent === 'Reservas online (Yape web)') s.textContent = 'Ventas extras (productos)';
  });

  // Métodos
  const metEl = document.getElementById('metodos-pago');
  if (metEl) {
    if (!f.metodos || f.metodos.length === 0) {
      metEl.innerHTML = '<p style="color:var(--gray-mid);font-size:0.85rem;">Aún no hay pagos este mes.</p>';
    } else {
      const totalMet = f.metodos.reduce((s, m) => s + m.total, 0) || 1;
      metEl.innerHTML = f.metodos.map(m => {
        const pct = (m.total / totalMet) * 100;
        return `
          <div style="margin-bottom:1rem;">
            <div style="display:flex;justify-content:space-between;font-size:0.85rem;margin-bottom:0.3rem;">
              <strong>${m.metodo}</strong>
              <span class="text-orange">S/ ${Math.round(m.total).toLocaleString('es-PE')} <small style="color:var(--gray-mid);">(${pct.toFixed(0)}%)</small></span>
            </div>
            <div style="height:8px;background:var(--gray-soft);border-radius:4px;overflow:hidden;">
              <div style="width:${pct}%;height:100%;background:var(--orange);"></div>
            </div>
          </div>
        `;
      }).join('');
    }
  }

  // Proyecciones
  const sociosAct = (f.socios && f.socios.activos) || 0;
  const proyBuena = (sociosAct + ((f.socios && f.socios.vencidos) || 0)) * 80;
  const proyActual = sociosAct * 80;
  const diaActual = new Date().getDate();
  const promedioDiario = f.mes.total / Math.max(diaActual, 1);
  setText('proj-buena', 'S/ ' + Math.round(proyBuena).toLocaleString('es-PE'));
  setText('proj-actual', 'S/ ' + Math.round(proyActual).toLocaleString('es-PE'));
  setText('proj-diario', 'S/ ' + Math.round(promedioDiario).toLocaleString('es-PE'));
}

// ============ EXTRAS ============
async function renderExtras() {
  let extras = [];
  try { extras = await api.getExtras(); } catch (e) {}
  if (!Array.isArray(extras)) extras = [];

  const inicioMes = new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString().split('T')[0];
  const extrasMes = extras.filter(e => e.fecha >= inicioMes);

  const setVal = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = v; };
  const totalMes = extrasMes.reduce((s, e) => s + e.monto, 0);
  setVal('extras-total-mes', 'S/ ' + Math.round(totalMes).toLocaleString('es-PE'));
  setVal('extras-count-mes', `${extrasMes.length} ventas`);

  const porCat = {};
  extrasMes.forEach(e => { porCat[e.categoria] = (porCat[e.categoria] || 0) + e.monto; });
  setVal('extras-aguas', 'S/ ' + Math.round((porCat['Aguas/Bebidas'] || 0) + (porCat['Energizantes'] || 0)).toLocaleString('es-PE'));
  setVal('extras-suplementos', 'S/ ' + Math.round((porCat['Suplementos'] || 0) + (porCat['Proteína'] || 0) + (porCat['Creatina'] || 0)).toLocaleString('es-PE'));
  setVal('extras-ropa', 'S/ ' + Math.round((porCat['Ropa'] || 0) + (porCat['Toallas'] || 0)).toLocaleString('es-PE'));

  const recent = extras.slice(0, 20);
  const body = document.getElementById('extras-body');
  if (!body) return;
  if (recent.length === 0) {
    body.innerHTML = '<tr><td colspan="6" style="text-align:center;color:var(--gray-mid);padding:2rem;">Sin ventas extras todavía.</td></tr>';
    return;
  }
  body.innerHTML = recent.map(e => `
    <tr>
      <td>${formatDate(e.fecha)}</td>
      <td><strong>${e.categoria}</strong></td>
      <td>${e.descripcion || '—'}</td>
      <td><strong>S/ ${formatPrice(e.monto)}</strong></td>
      <td><span class="tag">${e.metodo}</span></td>
      <td><button class="link-orange" style="color:var(--red);" data-extra-del="${e.id}">Borrar</button></td>
    </tr>
  `).join('');

  body.querySelectorAll('[data-extra-del]').forEach(btn => {
    btn.addEventListener('click', async () => {
      if (!confirm('¿Borrar este ingreso?')) return;
      const r = await api.deleteExtra(parseInt(btn.dataset.extraDel));
      if (r.error) { showToast(r.error, 'error'); return; }
      showToast('Borrado');
      renderExtras(); renderFinanzas(); renderDashboard();
    });
  });
}

function openModalExtra() {
  const m = document.getElementById('modal-extra');
  if (!m) return;
  m.querySelector('[name=fecha]').value = new Date().toISOString().split('T')[0];
  m.hidden = false;
}

const formExtra = document.getElementById('form-nuevo-extra');
if (formExtra) {
  formExtra.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = Object.fromEntries(fd);
    const res = await api.createExtra(data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast(`Ingreso de S/ ${data.monto} registrado · ${data.categoria}`);
    closeModal('modal-extra');
    e.target.reset();
    renderExtras(); renderFinanzas(); renderDashboard();
  });
}


// ============ MODALES ============
function openModalNuevaClase() {
  const m = document.getElementById('modal-clase-new');
  if (!m) return;
  const t = new Date(); t.setDate(t.getDate() + 1);
  m.querySelector('[name=fecha]').value = t.toISOString().split('T')[0];
  m.hidden = false;
}

function closeModal(id) {
  const m = document.getElementById(id);
  if (!m) return;
  m.hidden = true;
  const f = m.querySelector('form');
  if (f) f.reset();
}

const formClase = document.getElementById('form-nueva-clase');
if (formClase) {
  formClase.addEventListener('submit', async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const data = {
      titulo: fd.get('titulo').trim(),
      instructor: fd.get('instructor').trim(),
      fecha: fd.get('fecha'),
      hora: fd.get('hora'),
      descripcion: fd.get('descripcion').trim(),
      imagen: fd.get('imagen').trim() || '',
      capacidad: parseInt(fd.get('capacidad')) || 20,
      precio: parseFloat(fd.get('precio')) || 15
    };
    const res = await api.createClass(data);
    if (res.error) { showToast(res.error, 'error'); return; }
    showToast(`Clase ${data.titulo} creada`);
    closeModal('modal-clase-new');
    renderClases(); renderDashboard();
  });
}

// ============ Botones Finanzas (Actualizar + Exportar CSV) ============
document.addEventListener('DOMContentLoaded', () => {
  const btnAct = document.getElementById('btn-actualizar-fin');
  if (btnAct) {
    btnAct.addEventListener('click', async () => {
      btnAct.disabled = true;
      const o = btnAct.innerHTML;
      btnAct.innerHTML = '<span class="spinner"></span> Actualizando...';
      await renderFinanzas(); await renderMatriculas(); await renderDashboard(); await renderExtras();
      btnAct.innerHTML = o;
      btnAct.disabled = false;
      showToast('Finanzas actualizadas ✓');
    });
  }

  const btnExp = document.getElementById('btn-exportar-fin');
  if (btnExp) {
    btnExp.addEventListener('click', async () => {
      try {
        const [matriculas, extras] = await Promise.all([api.getMemberships(), api.getExtras()]);
        let csv = 'Tipo,Fecha,Cliente/Concepto,Detalle,Método,Monto,Estado\n';
        if (Array.isArray(matriculas)) {
          matriculas.forEach(m => {
            csv += `Matrícula,${m.fecha_pago},"${m.nombre}","${m.concepto}",${m.metodo},${m.monto},${m.estado}\n`;
          });
        }
        if (Array.isArray(extras)) {
          extras.forEach(e => {
            csv += `Venta extra,${e.fecha},"${e.categoria}","${e.descripcion || ''}",${e.metodo},${e.monto},completado\n`;
          });
        }
        const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `finanzas-zonavip-${new Date().toISOString().split('T')[0]}.csv`;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        URL.revokeObjectURL(url);
        showToast('Reporte descargado ✓');
      } catch (e) {
        showToast('Error al exportar', 'error');
      }
    });
  }
});
