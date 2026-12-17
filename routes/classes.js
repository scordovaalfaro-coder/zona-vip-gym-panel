const express = require('express');
const router = express.Router();
const { query, queryAll, queryOne } = require('../db');
const { authenticateToken, requireAdmin } = require('../middleware/auth');
const { hoy } = require('../utils/fecha');

router.get('/', authenticateToken, async (req, res) => {
  try {
    const classes = await queryAll("SELECT * FROM classes WHERE estado = 'activa' ORDER BY fecha ASC, hora ASC");
    res.json(classes);
  } catch (err) { res.status(500).json({ error: 'Error al obtener clases' }); }
});

router.get('/next', async (req, res) => {
  try {
    const next = await queryOne("SELECT * FROM classes WHERE estado = 'activa' AND fecha >= $1 ORDER BY fecha ASC, hora ASC LIMIT 1", [hoy()]);
    res.json(next || null);
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

router.get('/:id', authenticateToken, async (req, res) => {
  try {
    const cls = await queryOne('SELECT * FROM classes WHERE id = $1', [req.params.id]);
    if (!cls) return res.status(404).json({ error: 'No encontrada' });
    res.json(cls);
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  const { titulo, instructor, fecha, hora, descripcion, imagen, capacidad, precio } = req.body;
  if (!titulo || !instructor || !fecha || !hora) {
    return res.status(400).json({ error: 'Faltan campos obligatorios' });
  }
  try {
    const r = await query(
      `INSERT INTO classes (titulo, instructor, fecha, hora, descripcion, imagen, capacidad, precio, estado)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'activa') RETURNING id`,
      [titulo, instructor, fecha, hora, descripcion || '', imagen || '', capacidad || 20, precio || 15]
    );
    res.status(201).json({ id: r.rows[0].id, message: 'Clase creada' });
  } catch (err) { res.status(500).json({ error: 'Error al crear clase' }); }
});

router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    await query('DELETE FROM classes WHERE id = $1', [req.params.id]);
    res.json({ message: 'Eliminada' });
  } catch (err) { res.status(500).json({ error: 'Error' }); }
});

module.exports = router;
