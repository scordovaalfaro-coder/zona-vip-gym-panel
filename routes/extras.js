const express = require('express');
const router = express.Router();
const { query, queryAll } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');

router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const rows = await queryAll('SELECT * FROM extra_sales ORDER BY fecha DESC, id DESC');
    res.json(rows);
  } catch (err) { res.status(500).json({ error: 'Error al obtener ventas' }); }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { categoria, descripcion, monto, metodo, fecha, notas } = req.body;
  if (!categoria || !monto || !fecha) return res.status(400).json({ error: 'Faltan campos' });
  try {
    const r = await query(
      `INSERT INTO extra_sales (categoria, descripcion, monto, metodo, fecha, notas)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING id`,
      [categoria, descripcion || '', parseFloat(monto), metodo || 'Efectivo', fecha, notas || '']
    );
    res.status(201).json({ id: r.rows[0].id });
  } catch (err) { res.status(500).json({ error: 'Error al guardar' }); }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await query('DELETE FROM extra_sales WHERE id = $1', [req.params.id]);
    res.json({ message: 'Eliminado' });
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

module.exports = router;
