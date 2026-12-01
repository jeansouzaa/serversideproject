const assert = require('node:assert/strict');
const app = require('./src/app');
const { inicializarAplicacao } = require('./src/server');
const { sequelize, Categoria, Prestador, Servico, Usuario } = require('./src/models');

async function requisitar(baseUrl, caminho, opcoes = {}) {
  const headers = { ...(opcoes.headers || {}) };
  if (opcoes.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (opcoes.token) {
    headers.Authorization = `Bearer ${opcoes.token}`;
  }

  const resposta = await fetch(`${baseUrl}${caminho}`, {
    method: opcoes.method || 'GET',
    headers,
    body: opcoes.body !== undefined ? JSON.stringify(opcoes.body) : undefined,
  });

  const texto = await resposta.text();
  let dados = null;
  if (texto) {
    dados = JSON.parse(texto);
  }

  return { status: resposta.status, dados };
}

async function executarTestes() {
  await inicializarAplicacao();

  const servidor = await new Promise((resolve) => {
    const srv = app.listen(0, () => resolve(srv));
  });

  const endereco = servidor.address();
  const baseUrl = `http://127.0.0.1:${endereco.port}`;
  const sufixo = Date.now();

  const categoriasCriadas = [];
  const prestadoresCriados = [];
  const servicosCriados = [];
  const usuariosCriados = [];

  try {
    const resHealth = await requisitar(baseUrl, '/health');
    assert.equal(resHealth.status, 200);
    assert.equal(resHealth.dados.status, 'ok');

    const resSemToken = await requisitar(baseUrl, '/categorias', {
      method: 'POST',
      body: { nome_categoria: `SemToken_${sufixo}` },
    });
    assert.equal(resSemToken.status, 401);

    const resProcSemToken = await requisitar(baseUrl, '/prestadores/com-servico', {
      method: 'POST',
      body: {
        nome_prestador: `SemToken_${sufixo}`,
        tempo_experiencia: 4,
        id_categoria: 1,
        nome_servico: `ServicoSemToken_${sufixo}`,
      },
    });
    assert.equal(resProcSemToken.status, 401);

    const resLoginAdmin = await requisitar(baseUrl, '/auth/login', {
      method: 'POST',
      body: { username: 'admin', senha: '123456' },
    });
    assert.equal(resLoginAdmin.status, 200);
    assert.ok(resLoginAdmin.dados.token);
    assert.equal(resLoginAdmin.dados.usuario.username, 'admin');
    const token = resLoginAdmin.dados.token;

    const nomeUsuarioTeste = `usuario_teste_${sufixo}`;
    const resRegister = await requisitar(baseUrl, '/auth/register', {
      method: 'POST',
      body: { username: nomeUsuarioTeste, senha: 'segredo123' },
    });
    assert.equal(resRegister.status, 201);
    assert.equal(resRegister.dados.username, nomeUsuarioTeste);
    usuariosCriados.push(resRegister.dados.id_usuario);

    const resLoginNovo = await requisitar(baseUrl, '/auth/login', {
      method: 'POST',
      body: { username: nomeUsuarioTeste, senha: 'segredo123' },
    });
    assert.equal(resLoginNovo.status, 200);
    assert.ok(resLoginNovo.dados.token);

    const nomeCatA = `Eletrica_${sufixo}`;
    const resCriarCatA = await requisitar(baseUrl, '/categorias', {
      method: 'POST',
      token,
      body: { nome_categoria: nomeCatA },
    });
    assert.equal(resCriarCatA.status, 201);
    const idCatA = resCriarCatA.dados.id_categoria;
    categoriasCriadas.push(idCatA);

    const resCriarCatB = await requisitar(baseUrl, '/categorias', {
      method: 'POST',
      token,
      body: { nome_categoria: `Carpintaria_${sufixo}` },
    });
    assert.equal(resCriarCatB.status, 201);
    const idCatB = resCriarCatB.dados.id_categoria;
    categoriasCriadas.push(idCatB);

    const resListarCats = await requisitar(baseUrl, '/categorias');
    assert.equal(resListarCats.status, 200);
    assert.ok(resListarCats.dados.some((c) => c.id_categoria === idCatA));

    const resBuscarCat = await requisitar(baseUrl, `/categorias/${idCatB}`);
    assert.equal(resBuscarCat.status, 200);
    assert.equal(resBuscarCat.dados.nome_categoria, `Carpintaria_${sufixo}`);

    const nomeCatBAtualizado = `Marcenaria_${sufixo}`;
    const resAtualizarCatB = await requisitar(baseUrl, `/categorias/${idCatB}`, {
      method: 'PUT',
      token,
      body: { nome_categoria: nomeCatBAtualizado },
    });
    assert.equal(resAtualizarCatB.status, 200);
    assert.equal(resAtualizarCatB.dados.nome_categoria, nomeCatBAtualizado);

    const casosExperiencia = [
      { anos: 2, esperado: 100 },
      { anos: 3, esperado: 130 },
      { anos: 4, esperado: 150 },
      { anos: 5, esperado: 150 },
      { anos: 6, esperado: 175 },
    ];

    for (let i = 0; i < casosExperiencia.length; i += 1) {
      const caso = casosExperiencia[i];
      const resPrestador = await requisitar(baseUrl, '/prestadores', {
        method: 'POST',
        token,
        body: {
          nome_prestador: `Prestador_${caso.anos}_${sufixo}`,
          tempo_experiencia: caso.anos,
          id_categoria: idCatA,
        },
      });
      assert.equal(resPrestador.status, 201);
      const codigoPrestador = resPrestador.dados.codigo_prestador;
      prestadoresCriados.push(codigoPrestador);

      const resServico = await requisitar(baseUrl, '/servicos', {
        method: 'POST',
        token,
        body: {
          nome_servico: `Instalacao_${caso.anos}_${sufixo}`,
          codigo_prestador: codigoPrestador,
        },
      });
      assert.equal(resServico.status, 201);
      assert.equal(resServico.dados.vlr_servico, caso.esperado);
      servicosCriados.push(resServico.dados.id_servico);
    }

    const resPrestadorComServico = await requisitar(baseUrl, '/prestadores/com-servico', {
      method: 'POST',
      token,
      body: {
        nome_prestador: `Prestador_Proc_${sufixo}`,
        tempo_experiencia: 4,
        id_categoria: idCatA,
        nome_servico: `Servico_Proc_${sufixo}`,
      },
    });
    assert.equal(resPrestadorComServico.status, 201);
    assert.equal(resPrestadorComServico.dados.nome_prestador, `Prestador_Proc_${sufixo}`);
    assert.equal(resPrestadorComServico.dados.servicos.length, 1);
    assert.equal(resPrestadorComServico.dados.servicos[0].vlr_servico, 150);
    prestadoresCriados.push(resPrestadorComServico.dados.codigo_prestador);
    servicosCriados.push(resPrestadorComServico.dados.servicos[0].id_servico);

    const resPrestadorSemServico = await requisitar(baseUrl, '/prestadores', {
      method: 'POST',
      token,
      body: {
        nome_prestador: `Prestador_Sem_Servico_${sufixo}`,
        tempo_experiencia: 2,
        id_categoria: idCatA,
      },
    });
    assert.equal(resPrestadorSemServico.status, 201);
    const codigoSemServico = resPrestadorSemServico.dados.codigo_prestador;
    prestadoresCriados.push(codigoSemServico);

    const resViewSemServico = await requisitar(baseUrl, '/prestadores/sem-servico');
    assert.equal(resViewSemServico.status, 200);
    assert.ok(resViewSemServico.dados.some((p) => p.codigo_prestador === codigoSemServico));

    const resViewResumo = await requisitar(baseUrl, '/categorias/resumo-valores');
    assert.equal(resViewResumo.status, 200);
    const resumoCatA = resViewResumo.dados.find((c) => c.id_categoria === idCatA);
    assert.ok(resumoCatA);
    assert.equal(Number(resumoCatA.total_servicos), 6);

    const resFiltrarServicos = await requisitar(
      baseUrl,
      `/servicos/filtrar?categoria=${encodeURIComponent(nomeCatA)}&valorMaximo=150&experienciaMinima=3`
    );
    assert.equal(resFiltrarServicos.status, 200);
    assert.ok(resFiltrarServicos.dados.length >= 4);
    assert.ok(
      resFiltrarServicos.dados.every(
        (s) => Number(s.vlr_servico) <= 150 && Number(s.tempo_experiencia) >= 3
      )
    );

    const resCatalogo = await requisitar(baseUrl, '/servicos/catalogo');
    assert.equal(resCatalogo.status, 200);
    const itemCatalogo = resCatalogo.dados.find((s) => s.id_servico === servicosCriados[0]);
    assert.ok(itemCatalogo);
    assert.equal(itemCatalogo.nome_categoria, nomeCatA);
    assert.equal(itemCatalogo.nome_prestador, `Prestador_2_${sufixo}`);

    const resExperienciaCat = await requisitar(baseUrl, '/categorias/experiencia');
    assert.equal(resExperienciaCat.status, 200);
    const expCatA = resExperienciaCat.dados.find((c) => c.id_categoria === idCatA);
    const expCatB = resExperienciaCat.dados.find((c) => c.id_categoria === idCatB);
    assert.ok(expCatA);
    assert.ok(Number(expCatA.total_prestadores) >= 1);
    assert.ok(expCatB);
    assert.equal(Number(expCatB.total_prestadores), 0);

    const resExperientes = await requisitar(baseUrl, '/prestadores/experientes');
    assert.equal(resExperientes.status, 200);
    assert.ok(resExperientes.dados.every((p) => Number(p.tempo_experiencia) > 3));
    assert.ok(
      resExperientes.dados.some(
        (p) => p.codigo_prestador === prestadoresCriados[2] && Number(p.total_servicos) >= 1
      )
    );

    const resDeleteCatVinculada = await requisitar(baseUrl, `/categorias/${idCatA}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(resDeleteCatVinculada.status, 409);

    const codigoPrimeiroPrestador = prestadoresCriados[0];
    const idPrimeiroServico = servicosCriados[0];

    const resAtualizarPrestador = await requisitar(baseUrl, `/prestadores/${codigoPrimeiroPrestador}`, {
      method: 'PUT',
      token,
      body: {
        nome_prestador: `Prestador_Atualizado_${sufixo}`,
        tempo_experiencia: 6,
      },
    });
    assert.equal(resAtualizarPrestador.status, 200);
    assert.equal(resAtualizarPrestador.dados.tempo_experiencia, 6);

    const resServicoRecalculado = await requisitar(baseUrl, `/servicos/${idPrimeiroServico}`);
    assert.equal(resServicoRecalculado.status, 200);
    assert.equal(resServicoRecalculado.dados.vlr_servico, 175);

    const resAtualizarServico = await requisitar(baseUrl, `/servicos/${idPrimeiroServico}`, {
      method: 'PUT',
      token,
      body: {
        nome_servico: `Instalacao_Principal_${sufixo}`,
      },
    });
    assert.equal(resAtualizarServico.status, 200);
    assert.equal(resAtualizarServico.dados.nome_servico, `Instalacao_Principal_${sufixo}`);

    const resPorCatId = await requisitar(baseUrl, `/prestadores/categoria/${idCatA}`);
    assert.equal(resPorCatId.status, 200);
    assert.equal(resPorCatId.dados.length, 7);

    const resPorCatNome = await requisitar(baseUrl, `/prestadores/categoria/${encodeURIComponent(nomeCatA)}`);
    assert.equal(resPorCatNome.status, 200);
    assert.equal(resPorCatNome.dados.length, 7);

    const resPorServId = await requisitar(baseUrl, `/prestadores/servico/${idPrimeiroServico}`);
    assert.equal(resPorServId.status, 200);
    assert.equal(resPorServId.dados.length, 1);
    assert.equal(resPorServId.dados[0].codigo_prestador, codigoPrimeiroPrestador);

    const resPorServNome = await requisitar(
      baseUrl,
      `/prestadores/servico/${encodeURIComponent(`Instalacao_Principal_${sufixo}`)}`
    );
    assert.equal(resPorServNome.status, 200);
    assert.equal(resPorServNome.dados.length, 1);

    const resExcluirServico = await requisitar(baseUrl, `/servicos/${servicosCriados[4]}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(resExcluirServico.status, 204);

    const resExcluirPrestador = await requisitar(baseUrl, `/prestadores/${prestadoresCriados[4]}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(resExcluirPrestador.status, 204);

    const resBuscarPrestadorRemovido = await requisitar(baseUrl, `/prestadores/${prestadoresCriados[4]}`);
    assert.equal(resBuscarPrestadorRemovido.status, 404);

    const resExcluirCatB = await requisitar(baseUrl, `/categorias/${idCatB}`, {
      method: 'DELETE',
      token,
    });
    assert.equal(resExcluirCatB.status, 204);

    console.log('Todos os testes passaram com sucesso!');
  } finally {
    if (servicosCriados.length > 0) {
      await Servico.destroy({ where: { id_servico: servicosCriados } });
    }
    if (prestadoresCriados.length > 0) {
      await Prestador.destroy({ where: { codigo_prestador: prestadoresCriados } });
    }
    if (categoriasCriadas.length > 0) {
      await Categoria.destroy({ where: { id_categoria: categoriasCriadas } });
    }
    if (usuariosCriados.length > 0) {
      await Usuario.destroy({ where: { id_usuario: usuariosCriados } });
    }
    await new Promise((resolve) => servidor.close(resolve));
    await sequelize.close();
  }
}

executarTestes().catch((erro) => {
  console.error('Falha nos testes:', erro);
  process.exit(1);
});
