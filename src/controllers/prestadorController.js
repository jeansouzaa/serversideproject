const { Op, QueryTypes } = require('sequelize');
const { sequelize, Prestador, Categoria, Servico } = require('../models');

function montarFiltroCategoria(filtroCategoria) {
  if (/^\d+$/.test(String(filtroCategoria).trim())) {
    return {
      wherePrestador: { id_categoria: Number(filtroCategoria) },
      includeCategoria: {
        model: Categoria,
        as: 'categoria',
      },
    };
  }

  return {
    wherePrestador: {},
    includeCategoria: {
      model: Categoria,
      as: 'categoria',
      where: {
        nome_categoria: {
          [Op.like]: `%${String(filtroCategoria).trim()}%`,
        },
      },
      required: true,
    },
  };
}

function montarIncludeServico(filtroServico) {
  if (/^\d+$/.test(String(filtroServico).trim())) {
    return {
      model: Servico,
      as: 'servicos',
      where: {
        id_servico: Number(filtroServico),
      },
      required: true,
    };
  }

  return {
    model: Servico,
    as: 'servicos',
    where: {
      nome_servico: {
        [Op.like]: `%${String(filtroServico).trim()}%`,
      },
    },
    required: true,
  };
}

async function listarPrestadores(req, res, next) {
  try {
    const { categoria, servico } = req.query;
    const wherePrestador = {};
    let includeCategoria = { model: Categoria, as: 'categoria' };
    let includeServicos = { model: Servico, as: 'servicos' };

    if (categoria !== undefined && String(categoria).trim() !== '') {
      const filtroCat = montarFiltroCategoria(categoria);
      Object.assign(wherePrestador, filtroCat.wherePrestador);
      includeCategoria = filtroCat.includeCategoria;
    }

    if (servico !== undefined && String(servico).trim() !== '') {
      includeServicos = montarIncludeServico(servico);
    }

    const prestadores = await Prestador.findAll({
      where: wherePrestador,
      include: [includeCategoria, includeServicos],
      order: [['codigo_prestador', 'ASC']],
    });

    return res.status(200).json(prestadores);
  } catch (erro) {
    return next(erro);
  }
}

async function listarPrestadoresSemServico(req, res, next) {
  try {
    const prestadores = await sequelize.query('SELECT * FROM vw_prestadores_sem_servico', {
      type: QueryTypes.SELECT,
    });
    return res.status(200).json(prestadores);
  } catch (erro) {
    return next(erro);
  }
}

async function listarPrestadoresExperientes(req, res, next) {
  try {
    const prestadores = await sequelize.query(
      `SELECT
        p.codigo_prestador,
        p.nome_prestador,
        p.tempo_experiencia,
        COUNT(s.id_servico) AS total_servicos,
        AVG(s.vlr_servico) AS valor_medio_hora,
        SUM(s.vlr_servico) AS soma_valores_servicos
      FROM prestador p
      INNER JOIN servico s ON s.codigo_prestador = p.codigo_prestador
      WHERE p.tempo_experiencia > 3
      GROUP BY p.codigo_prestador, p.nome_prestador, p.tempo_experiencia
      HAVING COUNT(s.id_servico) >= 1
      ORDER BY valor_medio_hora DESC, total_servicos DESC`,
      { type: QueryTypes.SELECT }
    );
    return res.status(200).json(prestadores);
  } catch (erro) {
    return next(erro);
  }
}

async function buscarPrestadoresPorCategoria(req, res, next) {
  try {
    const { wherePrestador, includeCategoria } = montarFiltroCategoria(req.params.categoria);

    const prestadores = await Prestador.findAll({
      where: wherePrestador,
      include: [includeCategoria, { model: Servico, as: 'servicos' }],
      order: [['codigo_prestador', 'ASC']],
    });

    return res.status(200).json(prestadores);
  } catch (erro) {
    return next(erro);
  }
}

async function buscarPrestadoresPorServico(req, res, next) {
  try {
    const includeServicos = montarIncludeServico(req.params.servico);

    const prestadores = await Prestador.findAll({
      include: [{ model: Categoria, as: 'categoria' }, includeServicos],
      order: [['codigo_prestador', 'ASC']],
    });

    return res.status(200).json(prestadores);
  } catch (erro) {
    return next(erro);
  }
}

async function buscarPrestadorPorCodigo(req, res, next) {
  try {
    const prestador = await Prestador.findByPk(req.params.codigo, {
      include: [
        { model: Categoria, as: 'categoria' },
        { model: Servico, as: 'servicos' },
      ],
    });

    if (!prestador) {
      return res.status(404).json({ erro: 'Prestador não encontrado' });
    }

    return res.status(200).json(prestador);
  } catch (erro) {
    return next(erro);
  }
}

async function criarPrestador(req, res, next) {
  try {
    const { nome_prestador, tempo_experiencia, id_categoria } = req.body;

    if (typeof nome_prestador !== 'string' || !nome_prestador.trim()) {
      return res.status(400).json({ erro: 'O campo nome_prestador é obrigatório' });
    }

    const experiencia = tempo_experiencia === undefined ? 0 : Number(tempo_experiencia);
    if (tempo_experiencia === null || !Number.isInteger(experiencia) || experiencia < 0) {
      return res.status(400).json({ erro: 'O campo tempo_experiencia deve ser um número inteiro maior ou igual a zero' });
    }

    if (!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0) {
      return res.status(400).json({ erro: 'O campo id_categoria é obrigatório e deve ser válido' });
    }

    const categoria = await Categoria.findByPk(Number(id_categoria));
    if (!categoria) {
      return res.status(404).json({ erro: 'Categoria informada não encontrada' });
    }

    const prestador = await Prestador.create({
      nome_prestador: nome_prestador.trim(),
      tempo_experiencia: experiencia,
      id_categoria: categoria.id_categoria,
    });

    const prestadorCompleto = await Prestador.findByPk(prestador.codigo_prestador, {
      include: [{ model: Categoria, as: 'categoria' }],
    });

    return res.status(201).json(prestadorCompleto);
  } catch (erro) {
    return next(erro);
  }
}

async function criarPrestadorComServico(req, res, next) {
  try {
    const { nome_prestador, tempo_experiencia, id_categoria, nome_servico } = req.body;

    if (typeof nome_prestador !== 'string' || !nome_prestador.trim()) {
      return res.status(400).json({ erro: 'O campo nome_prestador é obrigatório' });
    }

    if (typeof nome_servico !== 'string' || !nome_servico.trim()) {
      return res.status(400).json({ erro: 'O campo nome_servico é obrigatório' });
    }

    const experiencia = tempo_experiencia === undefined ? 0 : Number(tempo_experiencia);
    if (tempo_experiencia === null || !Number.isInteger(experiencia) || experiencia < 0) {
      return res.status(400).json({ erro: 'O campo tempo_experiencia deve ser um número inteiro maior ou igual a zero' });
    }

    if (!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0) {
      return res.status(400).json({ erro: 'O campo id_categoria é obrigatório e deve ser válido' });
    }

    const categoria = await Categoria.findByPk(Number(id_categoria));
    if (!categoria) {
      return res.status(404).json({ erro: 'Categoria informada não encontrada' });
    }

    const nomePrestador = nome_prestador.trim();
    const nomeServico = nome_servico.trim();

    await sequelize.query('CALL sp_cadastrar_prestador_com_servico(?, ?, ?, ?)', {
      replacements: [nomePrestador, experiencia, categoria.id_categoria, nomeServico],
    });

    const prestadorCriado = await Prestador.findOne({
      where: {
        nome_prestador: nomePrestador,
        tempo_experiencia: experiencia,
        id_categoria: categoria.id_categoria,
      },
      include: [
        { model: Categoria, as: 'categoria' },
        { model: Servico, as: 'servicos' },
      ],
      order: [['codigo_prestador', 'DESC']],
    });

    return res.status(201).json(prestadorCriado);
  } catch (erro) {
    return next(erro);
  }
}

async function atualizarPrestador(req, res, next) {
  try {
    const prestador = await Prestador.findByPk(req.params.codigo);

    if (!prestador) {
      return res.status(404).json({ erro: 'Prestador não encontrado' });
    }

    const { nome_prestador, tempo_experiencia, id_categoria } = req.body;
    const dadosAtualizacao = {};

    if (nome_prestador !== undefined) {
      if (typeof nome_prestador !== 'string' || !nome_prestador.trim()) {
        return res.status(400).json({ erro: 'O campo nome_prestador deve ser um texto válido' });
      }
      dadosAtualizacao.nome_prestador = nome_prestador.trim();
    }

    if (tempo_experiencia !== undefined) {
      const experiencia = Number(tempo_experiencia);
      if (tempo_experiencia === null || !Number.isInteger(experiencia) || experiencia < 0) {
        return res.status(400).json({ erro: 'O campo tempo_experiencia deve ser um número inteiro maior ou igual a zero' });
      }
      dadosAtualizacao.tempo_experiencia = experiencia;
    }

    if (id_categoria !== undefined) {
      if (!Number.isInteger(Number(id_categoria)) || Number(id_categoria) <= 0) {
        return res.status(400).json({ erro: 'O campo id_categoria deve ser válido' });
      }
      const categoria = await Categoria.findByPk(Number(id_categoria));
      if (!categoria) {
        return res.status(404).json({ erro: 'Categoria informada não encontrada' });
      }
      dadosAtualizacao.id_categoria = categoria.id_categoria;
    }

    await prestador.update(dadosAtualizacao);

    const prestadorAtualizado = await Prestador.findByPk(prestador.codigo_prestador, {
      include: [
        { model: Categoria, as: 'categoria' },
        { model: Servico, as: 'servicos' },
      ],
    });

    return res.status(200).json(prestadorAtualizado);
  } catch (erro) {
    return next(erro);
  }
}

async function removerPrestador(req, res, next) {
  try {
    const prestador = await Prestador.findByPk(req.params.codigo);

    if (!prestador) {
      return res.status(404).json({ erro: 'Prestador não encontrado' });
    }

    await Servico.destroy({ where: { codigo_prestador: prestador.codigo_prestador } });
    await prestador.destroy();

    return res.status(204).send();
  } catch (erro) {
    return next(erro);
  }
}

module.exports = {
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
};
