const { QueryTypes } = require('sequelize');
const { sequelize, Categoria, Prestador } = require('../models');

async function listarCategorias(req, res, next) {
  try {
    const categorias = await Categoria.findAll({
      order: [['id_categoria', 'ASC']],
    });
    return res.status(200).json(categorias);
  } catch (erro) {
    return next(erro);
  }
}

async function resumoValoresPorCategoria(req, res, next) {
  try {
    const resumo = await sequelize.query('SELECT * FROM vw_resumo_valores_categoria', {
      type: QueryTypes.SELECT,
    });
    return res.status(200).json(resumo);
  } catch (erro) {
    return next(erro);
  }
}

async function experienciaPorCategoria(req, res, next) {
  try {
    const resultado = await sequelize.query(
      `SELECT
        c.id_categoria,
        c.nome_categoria,
        COUNT(p.codigo_prestador) AS total_prestadores,
        AVG(p.tempo_experiencia) AS media_experiencia,
        MAX(p.tempo_experiencia) AS maior_experiencia
      FROM categoria c
      LEFT JOIN prestador p ON p.id_categoria = c.id_categoria
      GROUP BY c.id_categoria, c.nome_categoria
      ORDER BY total_prestadores DESC, c.nome_categoria ASC`,
      { type: QueryTypes.SELECT }
    );
    return res.status(200).json(resultado);
  } catch (erro) {
    return next(erro);
  }
}

async function buscarCategoriaPorId(req, res, next) {
  try {
    const categoria = await Categoria.findByPk(req.params.id);

    if (!categoria) {
      return res.status(404).json({ erro: 'Categoria não encontrada' });
    }

    return res.status(200).json(categoria);
  } catch (erro) {
    return next(erro);
  }
}

async function criarCategoria(req, res, next) {
  try {
    const { nome_categoria } = req.body;

    if (typeof nome_categoria !== 'string' || !nome_categoria.trim()) {
      return res.status(400).json({ erro: 'O campo nome_categoria é obrigatório' });
    }

    const nomeLimpo = nome_categoria.trim();
    const existente = await Categoria.findOne({ where: { nome_categoria: nomeLimpo } });

    if (existente) {
      return res.status(409).json({ erro: 'Categoria já cadastrada' });
    }

    const categoria = await Categoria.create({ nome_categoria: nomeLimpo });
    return res.status(201).json(categoria);
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ erro: 'Categoria já cadastrada' });
    }
    return next(erro);
  }
}

async function atualizarCategoria(req, res, next) {
  try {
    const categoria = await Categoria.findByPk(req.params.id);

    if (!categoria) {
      return res.status(404).json({ erro: 'Categoria não encontrada' });
    }

    const { nome_categoria } = req.body;

    if (typeof nome_categoria !== 'string' || !nome_categoria.trim()) {
      return res.status(400).json({ erro: 'O campo nome_categoria é obrigatório' });
    }

    const nomeLimpo = nome_categoria.trim();
    const duplicada = await Categoria.findOne({ where: { nome_categoria: nomeLimpo } });

    if (duplicada && duplicada.id_categoria !== categoria.id_categoria) {
      return res.status(409).json({ erro: 'Já existe outra categoria com esse nome' });
    }

    await categoria.update({ nome_categoria: nomeLimpo });
    return res.status(200).json(categoria);
  } catch (erro) {
    if (erro.name === 'SequelizeUniqueConstraintError') {
      return res.status(409).json({ erro: 'Já existe outra categoria com esse nome' });
    }
    return next(erro);
  }
}

async function removerCategoria(req, res, next) {
  try {
    const categoria = await Categoria.findByPk(req.params.id);

    if (!categoria) {
      return res.status(404).json({ erro: 'Categoria não encontrada' });
    }

    const prestadoresVinculados = await Prestador.count({
      where: { id_categoria: categoria.id_categoria },
    });

    if (prestadoresVinculados > 0) {
      return res.status(409).json({
        erro: 'Não é possível excluir a categoria pois existem prestadores vinculados a ela',
      });
    }

    await categoria.destroy();
    return res.status(204).send();
  } catch (erro) {
    return next(erro);
  }
}

module.exports = {
  listarCategorias,
  resumoValoresPorCategoria,
  experienciaPorCategoria,
  buscarCategoriaPorId,
  criarCategoria,
  atualizarCategoria,
  removerCategoria,
};
