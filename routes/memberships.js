const express = require('express');
const router = express.Router();
const { query, queryAll, queryOne, actualizarEstadoMemberships } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { hoy, sumarDias, diaSemana } = require('../utils/fecha');

async function refreshStates() {
  try { await actualizarEstadoMemberships(); } catch (e) {}
}

router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await refreshStates();
    const rows = await queryAll('SELECT * FROM memberships ORDER BY fecha_vence DESC');
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al obtener matrículas' });
  }
});

// Reporte financiero
router.get('/finanzas', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await refreshStates();
    const fechaHoy = hoy();
    const [anio, mes, dia] = fechaHoy.split('-');
    const dow = diaSemana(fechaHoy);
    const semanaStr = sumarDias(fechaHoy, dow === 0 ? -6 : 1 - dow);
    const quincenaStr = `${anio}-${mes}-${Number(dia) <= 15 ? '01' : '16'}`;
    const inicioMes = `${anio}-${mes}-01`;
    const inicioAnio = `${anio}-01-01`;

    const sumMem = async (desde) => {
      const r = await queryOne(
        `SELECT COALESCE(SUM(monto),0) as total, COUNT(*)::int as cantidad FROM memberships WHERE fecha_pago >= $1`,
        [desde]
      );
      return { total: parseFloat(r.total), cantidad: r.cantidad };
    };

    const sumExtras = async (desde) => {
      const r = await queryOne(
        `SELECT COALESCE(SUM(monto),0) as total, COUNT(*)::int as cantidad FROM extra_sales WHERE fecha >= $1`,
        [desde]
      );
      return { total: parseFloat(r.total), cantidad: r.cantidad };
    };

    const finanzas = {
      hoy: { matriculas: await sumMem(fechaHoy), online: { total: 0, cantidad: 0 }, extras: await sumExtras(fechaHoy) },
      semana: { matriculas: await sumMem(semanaStr), online: { total: 0, cantidad: 0 }, extras: await sumExtras(semanaStr) },
      quincena: { matriculas: await sumMem(quincenaStr), online: { total: 0, cantidad: 0 }, extras: await sumExtras(quincenaStr) },
      mes: { matriculas: await sumMem(inicioMes), online: { total: 0, cantidad: 0 }, extras: await sumExtras(inicioMes) },
      anio: { matriculas: await sumMem(inicioAnio), online: { total: 0, cantidad: 0 }, extras: await sumExtras(inicioAnio) },
    };

    ['hoy', 'semana', 'quincena', 'mes', 'anio'].forEach(p => {
      finanzas[p].total = finanzas[p].matriculas.total + finanzas[p].extras.total;
      finanzas[p].cantidad = finanzas[p].matriculas.cantidad + finanzas[p].extras.cantidad;
    });

    // Métodos de pago del mes
    const metodos = await queryAll(`
      SELECT metodo, COALESCE(SUM(monto),0) as total, COUNT(*)::int as cantidad
      FROM memberships WHERE fecha_pago >= $1 GROUP BY metodo
      UNION ALL
      SELECT metodo, COALESCE(SUM(monto),0) as total, COUNT(*)::int as cantidad
      FROM extra_sales WHERE fecha >= $1 GROUP BY metodo
    `, [inicioMes]);

    const metodosAgg = {};
    metodos.forEach(m => {
      if (!metodosAgg[m.metodo]) metodosAgg[m.metodo] = { total: 0, cantidad: 0 };
      metodosAgg[m.metodo].total += parseFloat(m.total);
      metodosAgg[m.metodo].cantidad += parseInt(m.cantidad);
    });
    finanzas.metodos = Object.entries(metodosAgg).map(([metodo, v]) => ({ metodo, ...v }));

    const socios = await queryAll(`SELECT estado, COUNT(*)::int as cantidad FROM memberships GROUP BY estado`);
    const sociosAgg = { activos: 0, vencidos: 0 };
    socios.forEach(s => {
      if (s.estado === 'activa') sociosAgg.activos = s.cantidad;
      if (s.estado === 'vencida') sociosAgg.vencidos = s.cantidad;
    });
    finanzas.socios = sociosAgg;

    res.json(finanzas);
  } catch (err) {
    console.error('finanzas err:', err);
    res.status(500).json({ error: 'Error en finanzas' });
  }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { nombre, telefono, dni, concepto, monto, metodo, fecha_pago, fecha_vence, notas } = req.body;
  if (!nombre || !concepto || !monto || !fecha_pago || !fecha_vence) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const r = await query(
      `INSERT INTO memberships (nombre, telefono, dni, concepto, monto, metodo, fecha_pago, fecha_vence, notas, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'activa') RETURNING id`,
      [nombre.trim(), (telefono || '').trim(), (dni || '').trim(), concepto, parseFloat(monto), metodo || 'Efectivo', fecha_pago, fecha_vence, notas || '']
    );
    res.status(201).json({ id: r.rows[0].id });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Error al crear matrícula' });
  }
});

router.put('/:id/renew', authenticateToken, requireAdmin, async (req, res) => {
  const { dias, monto, metodo } = req.body;
  try {
    const m = await queryOne('SELECT * FROM memberships WHERE id = $1', [req.params.id]);
    if (!m) return res.status(404).json({ error: 'No encontrada' });
    const fechaHoy = hoy();
    const base = m.fecha_vence > fechaHoy ? m.fecha_vence : fechaHoy;
    const nuevoVence = sumarDias(base, parseInt(dias, 10) || 30);

    await query(
      `UPDATE memberships SET fecha_vence = $1, estado = 'activa', monto = monto + $2, metodo = COALESCE($3, metodo) WHERE id = $4`,
      [nuevoVence, parseFloat(monto || 0), metodo, req.params.id]
    );
    res.json({ message: 'Renovada', nuevoVence });
  } catch (err) { res.status(500).json({ error: 'Error al renovar' }); }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await query('DELETE FROM memberships WHERE id = $1', [req.params.id]);
    res.json({ message: 'Eliminada' });
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

module.exports = router;
