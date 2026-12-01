const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const categoriaRoutes = require('./routes/categoriaRoutes');
const prestadorRoutes = require('./routes/prestadorRoutes');
const servicoRoutes = require('./routes/servicoRoutes');

const app = express();

app.use(cors());
app.use(express.json());

app.get('/health', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

app.use('/auth', authRoutes);
app.use('/categorias', categoriaRoutes);
app.use('/prestadores', prestadorRoutes);
app.use('/servicos', servicoRoutes);

app.use((err, req, res, next) => {
  if (err && err.type === 'entity.parse.failed') {
    return res.status(400).json({ erro: 'JSON inválido no corpo da requisição' });
  }
  return res.status(500).json({ erro: 'Erro interno no servidor' });
});

module.exports = app;

