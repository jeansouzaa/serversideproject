const jwt = require('jsonwebtoken');

function autenticarToken(req, res, next) {
  const cabecalhoAutorizacao = req.headers.authorization;

  if (!cabecalhoAutorizacao || !cabecalhoAutorizacao.startsWith('Bearer ')) {
    return res.status(401).json({ erro: 'Token de autenticação não informado' });
  }

  const token = cabecalhoAutorizacao.slice(7).trim();

  if (!token) {
    return res.status(401).json({ erro: 'Token de autenticação não informado' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = payload;
    return next();
  } catch (erro) {
    return res.status(401).json({ erro: 'Token inválido ou expirado' });
  }
}

module.exports = {
  autenticarToken,
};

