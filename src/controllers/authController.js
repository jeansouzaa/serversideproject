const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Usuario } = require('../models');

async function registrar(req, res, next) {
  try {
    const identificador = req.body.username ?? req.body.usuario;
    const { senha } = req.body;

    if (typeof identificador !== 'string' || !identificador.trim()) {
      return res.status(400).json({ erro: 'O campo username é obrigatório' });
    }

    if (typeof senha !== 'string' || senha.length < 4) {
      return res.status(400).json({ erro: 'O campo senha deve ter pelo menos 4 caracteres' });
    }

    const nomeUsuario = identificador.trim();
    const existente = await Usuario.findOne({ where: { username: nomeUsuario } });

    if (existente) {
      return res.status(409).json({ erro: 'Usuário já cadastrado' });
    }

    const senhaHash = await bcrypt.hash(senha, 10);
    const novoUsuario = await Usuario.create({
      username: nomeUsuario,
      senha: senhaHash,
    });

    return res.status(201).json({
      id_usuario: novoUsuario.id_usuario,
      username: novoUsuario.username,
    });
  } catch (erro) {
    return next(erro);
  }
}

async function login(req, res, next) {
  try {
    const identificador = req.body.username ?? req.body.usuario;
    const { senha } = req.body;

    if (typeof identificador !== 'string' || !identificador.trim() || typeof senha !== 'string' || !senha) {
      return res.status(400).json({ erro: 'Username e senha são obrigatórios' });
    }

    const usuarioEncontrado = await Usuario.findOne({
      where: { username: identificador.trim() },
    });

    if (!usuarioEncontrado) {
      return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
    }

    const senhaValida = await bcrypt.compare(senha, usuarioEncontrado.senha);

    if (!senhaValida) {
      return res.status(401).json({ erro: 'Usuário ou senha inválidos' });
    }

    const dadosUsuario = {
      id_usuario: usuarioEncontrado.id_usuario,
      username: usuarioEncontrado.username,
    };

    const token = jwt.sign(dadosUsuario, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN || '2h',
    });

    return res.status(200).json({
      token,
      usuario: dadosUsuario,
    });
  } catch (erro) {
    return next(erro);
  }
}

module.exports = {
  registrar,
  login,
};
