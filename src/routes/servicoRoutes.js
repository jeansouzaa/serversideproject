const express = require('express');
const {
  listarServicos,
  catalogoServicos,
  filtrarServicos,
  buscarServicoPorId,
  criarServico,
  atualizarServico,
  removerServico,
} = require('../controllers/servicoController');
const { autenticarToken } = require('../middlewares/authMiddleware');

const router = express.Router();

router.get('/catalogo', catalogoServicos);
router.get('/filtrar', filtrarServicos);
router.get('/', listarServicos);
router.get('/:id', buscarServicoPorId);
router.post('/', autenticarToken, criarServico);
router.put('/:id', autenticarToken, atualizarServico);
router.delete('/:id', autenticarToken, removerServico);

module.exports = router;
