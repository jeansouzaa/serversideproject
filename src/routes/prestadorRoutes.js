const express = require('express');
const {
  listarPrestadores,
  listarPrestadoresSemServico,
  listarPrestadoresExperientes,
  buscarPrestadoresPorCategoria,
  buscarPrestadoresPorServico,
  buscarPrestadorPorCodigo,
  criarPrestador,
  criarPrestadorComServico,
  atualizarPrestador,
  removerPrestador,
} = require('../controllers/prestadorController');
const { autenticarToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/sem-servico', listarPrestadoresSemServico);
router.get('/experientes', listarPrestadoresExperientes);
router.get('/categoria/:categoria', buscarPrestadoresPorCategoria);
router.get('/servico/:servico', buscarPrestadoresPorServico);
router.get('/', listarPrestadores);
router.get('/:codigo', buscarPrestadorPorCodigo);
router.post('/com-servico', autenticarToken, criarPrestadorComServico);
router.post('/', autenticarToken, criarPrestador);
router.put('/:codigo', autenticarToken, atualizarPrestador);
router.delete('/:codigo', autenticarToken, removerPrestador);

module.exports = router;
