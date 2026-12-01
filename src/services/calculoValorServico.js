const VALOR_BASE_HORA = 100;

function calcularValorServico(tempoExperiencia) {
  const anos = Number(tempoExperiencia);

  if (!Number.isFinite(anos) || anos < 0) {
    throw new Error('Tempo de experiência inválido.');
  }

  if (anos > 5) {
    return Number((VALOR_BASE_HORA * 1.75).toFixed(2));
  }

  if (anos > 3) {
    return Number((VALOR_BASE_HORA * 1.5).toFixed(2));
  }

  if (anos === 3) {
    return Number((VALOR_BASE_HORA * 1.3).toFixed(2));
  }

  return VALOR_BASE_HORA;
}

module.exports = {
  VALOR_BASE_HORA,
  calcularValorServico,
};

