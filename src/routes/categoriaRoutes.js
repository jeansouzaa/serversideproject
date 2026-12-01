const express = require('express');
const {
  listarCategorias,
  resumoValoresPorCategoria,
  experienciaPorCategoria,
  buscarCategoriaPorId,
  criarCategoria,
  atualizarCategoria,
  removerCategoria,
} = require('../controllers/categoriaController');
const { autenticarToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/resumo-valores', resumoValoresPorCategoria);
router.get('/experiencia', experienciaPorCategoria);
router.get('/', listarCategorias);
router.get('/:id', buscarCategoriaPorId);
router.post('/', autenticarToken, criarCategoria);
router.put('/:id', autenticarToken, atualizarCategoria);
router.delete('/:id', autenticarToken, removerCategoria);

module.exports = router;
