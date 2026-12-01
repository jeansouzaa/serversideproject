const { QueryTypes } = require('sequelize');
const { sequelize, Servico, Prestador, Categoria } = require('../models');
const { calcularValorServico } = require('../services/calculoValorServico');

const includePrestadorComCategoria = {
  model: Prestador,
  as: 'prestador',
  include: [{ model: Categoria, as: 'categoria' }],
};

async function listarServicos(req, res, next) {
  try {
    const servicos = await Servico.findAll({
      include: [includePrestadorComCategoria],
      order: [['id_servico', 'ASC']],
    });
    return res.status(200).json(servicos);
  } catch (erro) {
    return next(erro);
  }
}

async function catalogoServicos(req, res, next) {
  try {
    const catalogo = await sequelize.query(
      `SELECT
        s.id_servico,
        s.nome_servico,
        s.vlr_servico,
        p.codigo_prestador,
        p.nome_prestador,
        p.tempo_experiencia,
        c.nome_categoria
      FROM servico s
      INNER JOIN prestador p ON p.codigo_prestador = s.codigo_prestador
      INNER JOIN categoria c ON c.id_categoria = p.id_categoria
      ORDER BY s.vlr_servico DESC, p.nome_prestador ASC`,
      { type: QueryTypes.SELECT }
    );
    return res.status(200).json(catalogo);
  } catch (erro) {
    return next(erro);
  }
}

async function filtrarServicos(req, res, next) {
  try {
    const categoria = req.query.categoria !== undefined ? String(req.query.categoria).trim() : '';
    const valorMaximoBruto = req.query.valorMaximo !== undefined ? req.query.valorMaximo : 999999.99;
    const experienciaMinimaBruta = req.query.experienciaMinima !== undefined ? req.query.experienciaMinima : 0;

    const valorMaximo = Number(valorMaximoBruto);
    if (!Number.isFinite(valorMaximo) || valorMaximo < 0) {
      return res.status(400).json({ erro: 'O parâmetro valorMaximo deve ser um número maior ou igual a zero' });
    }

    const experienciaMinima = Number(experienciaMinimaBruta);
    if (!Number.isInteger(experienciaMinima) || experienciaMinima < 0) {
      return res.status(400).json({ erro: 'O parâmetro experienciaMinima deve ser um número inteiro maior ou igual a zero' });
    }

    const resultado = await sequelize.query('CALL sp_buscar_servicos_filtrados(?, ?, ?)', {
      replacements: [categoria, valorMaximo, experienciaMinima],
    });

    const servicos = Array.isArray(resultado) && Array.isArray(resultado[0])
      ? resultado[0]
      : (Array.isArray(resultado) ? resultado : []);

    return res.status(200).json(servicos);
  } catch (erro) {
    return next(erro);
  }
}

async function buscarServicoPorId(req, res, next) {
  try {
    const servico = await Servico.findByPk(req.params.id, {
      include: [includePrestadorComCategoria],
    });

    if (!servico) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }

    return res.status(200).json(servico);
  } catch (erro) {
    return next(erro);
  }
}

async function criarServico(req, res, next) {
  try {
    const { nome_servico, codigo_prestador } = req.body;

    if (typeof nome_servico !== 'string' || !nome_servico.trim()) {
      return res.status(400).json({ erro: 'O campo nome_servico é obrigatório' });
    }

    if (!Number.isInteger(Number(codigo_prestador)) || Number(codigo_prestador) <= 0) {
      return res.status(400).json({ erro: 'O campo codigo_prestador é obrigatório e deve ser válido' });
    }

    const prestador = await Prestador.findByPk(Number(codigo_prestador));
    if (!prestador) {
      return res.status(404).json({ erro: 'Prestador informado não encontrado' });
    }

    const servico = await Servico.create({
      nome_servico: nome_servico.trim(),
      codigo_prestador: prestador.codigo_prestador,
    });

    const servicoCompleto = await Servico.findByPk(servico.id_servico, {
      include: [includePrestadorComCategoria],
    });

    return res.status(201).json(servicoCompleto);
  } catch (erro) {
    return next(erro);
  }
}

async function atualizarServico(req, res, next) {
  try {
    const servico = await Servico.findByPk(req.params.id);

    if (!servico) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }

    const { nome_servico, codigo_prestador } = req.body;
    const dadosAtualizacao = {};

    if (nome_servico !== undefined) {
      if (typeof nome_servico !== 'string' || !nome_servico.trim()) {
        return res.status(400).json({ erro: 'O campo nome_servico deve ser um texto válido' });
      }
      dadosAtualizacao.nome_servico = nome_servico.trim();
    }

    let codigoPrestadorAlvo = servico.codigo_prestador;
    if (codigo_prestador !== undefined) {
      if (!Number.isInteger(Number(codigo_prestador)) || Number(codigo_prestador) <= 0) {
        return res.status(400).json({ erro: 'O campo codigo_prestador deve ser válido' });
      }
      codigoPrestadorAlvo = Number(codigo_prestador);
      dadosAtualizacao.codigo_prestador = codigoPrestadorAlvo;
    }

    const prestador = await Prestador.findByPk(codigoPrestadorAlvo);
    if (!prestador) {
      return res.status(404).json({ erro: 'Prestador informado não encontrado' });
    }

    dadosAtualizacao.vlr_servico = calcularValorServico(prestador.tempo_experiencia);

    await servico.update(dadosAtualizacao);

    const servicoAtualizado = await Servico.findByPk(servico.id_servico, {
      include: [includePrestadorComCategoria],
    });

    return res.status(200).json(servicoAtualizado);
  } catch (erro) {
    return next(erro);
  }
}

async function removerServico(req, res, next) {
  try {
    const servico = await Servico.findByPk(req.params.id);

    if (!servico) {
      return res.status(404).json({ erro: 'Serviço não encontrado' });
    }

    await servico.destroy();
    return res.status(204).send();
  } catch (erro) {
    return next(erro);
  }
}

module.exports = {
  listarServicos,
  catalogoServicos,
  filtrarServicos,
  buscarServicoPorId,
  criarServico,
  atualizarServico,
  removerServico,
};
