# API REST - Prestadores de Serviços (N3)

Aplicação servidora desenvolvida em **Node.js** com **Express**, **Sequelize ORM**, **MariaDB** e autenticação via **JWT (JSON Web Token)**.

## Visão Geral e Arquitetura

A aplicação gerencia prestadores de serviços, suas categorias principais e os serviços realizados, conectando-se diretamente ao banco de dados `serverside` e integrando os **Triggers**, **Stored Procedures** e **Views** do MariaDB.

Estrutura de pastas:

- `src/config/database.js`: configuração do Sequelize com dialeto `mariadb` para o banco `serverside`.
- `src/models/`: modelos ORM mapeados para as tabelas existentes (`categoria`, `prestador`, `servico`, `usuario`) e seus relacionamentos (`src/models/index.js`).
- `src/services/calculoValorServico.js`: regra de cálculo de `vlr_servico` (utilizada no `PUT /servicos/:id`).
- `src/middlewares/authMiddleware.js`: validação do token JWT (`Authorization: Bearer <token>`).
- `src/controllers/` e `src/routes/`: controladores e rotas REST para `/auth`, `/categorias`, `/prestadores` e `/servicos`.
- `src/app.js` e `src/server.js`: inicialização do Express, autenticação da conexão com o banco e seed do usuário padrão.
- `database.sql`: script SQL de referência das tabelas.

## Regra de Negócio (`vlr_servico`) e Integração com MariaDB

O valor base de um serviço é fixo em **R$ 100,00/hora** e recebe acréscimo automático conforme o `tempo_experiencia` (em anos inteiros) do prestador:

| Tempo de Experiência | Acréscimo | Valor Final (`vlr_servico`) |
| --- | --- | --- |
| Menor que 3 anos | 0% | R$ 100,00 |
| Igual a 3 anos | +30% | R$ 130,00 |
| Maior que 3 e menor ou igual a 5 anos | +50% | R$ 150,00 |
| Maior que 5 anos | +75% | R$ 175,00 |

Objetos do banco `serverside` utilizados pela API:

- **Triggers:**
  - `trg_calcula_valor_servico_insert`: calcula automaticamente `vlr_servico` ao inserir em `servico` (`POST /servicos`).
  - `trg_recalcula_servicos_apos_experiencia`: recalcula automaticamente `vlr_servico` nos serviços vinculados quando `tempo_experiencia` é alterado (`PUT /prestadores/:codigo`).
- **Stored Procedures:**
  - `sp_cadastrar_prestador_com_servico`: acionada por `POST /prestadores/com-servico`.
  - `sp_buscar_servicos_filtrados`: acionada por `GET /servicos/filtrar`.
- **Views:**
  - `vw_resumo_valores_categoria`: exposta por `GET /categorias/resumo-valores`.
  - `vw_prestadores_sem_servico`: exposta por `GET /prestadores/sem-servico`.

## Pré-requisitos

- Node.js 18+
- Servidor MariaDB em execução com o banco `serverside`, tabelas, views, triggers e procedures já criados.

## Configuração e Execução

1. Instale as dependências:

```bash
npm install
```

2. Configure as variáveis de ambiente no arquivo `.env` (use `.env.example` como base):

```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=root
DB_NAME=serverside
JWT_SECRET=chave_secreta_jwt_n3_2026
JWT_EXPIRES_IN=2h
```

3. Inicie a aplicação:

```bash
npm start
```

Na inicialização, a aplicação autentica a conexão com o banco `serverside` e garante a existência do usuário padrão na tabela `usuario`:

- **Username:** `admin`
- **Senha:** `123456`

4. Execute os testes automatizados ponta a ponta:

```bash
npm test
```

## Autenticação JWT

As rotas de escrita (`POST`, `PUT`, `DELETE`) em `/categorias`, `/prestadores` e `/servicos` exigem autenticação via token JWT no cabeçalho HTTP:

```http
Authorization: Bearer <seu_token_jwt>
```

## Endpoints da API

### Saúde e Autenticação

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/health` | Não | Verifica se o servidor está ativo |
| `POST` | `/auth/register` | Não | Cadastra novo usuário (`username`, `senha`) e retorna `{ id_usuario, username }` |
| `POST` | `/auth/login` | Não | Autentica usuário (`username`, `senha`) e retorna `{ token, usuario: { id_usuario, username } }` |

### Categorias

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/categorias` | Não | Lista todas as categorias |
| `GET` | `/categorias/resumo-valores` | Não | Consulta resumo de valores por categoria (`vw_resumo_valores_categoria`) |
| `GET` | `/categorias/experiencia` | Não | Consulta quantidade, média e maior experiência dos prestadores por categoria |
| `GET` | `/categorias/:id` | Não | Busca categoria por `id_categoria` |
| `POST` | `/categorias` | Sim | Cria nova categoria (`nome_categoria`) |
| `PUT` | `/categorias/:id` | Sim | Atualiza categoria existente |
| `DELETE` | `/categorias/:id` | Sim | Remove categoria (bloqueia com `409` se houver prestadores vinculados) |

### Prestadores

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/prestadores` | Não | Lista prestadores (aceita `?categoria=` e `?servico=`) |
| `GET` | `/prestadores/sem-servico` | Não | Lista prestadores sem serviços vinculados (`vw_prestadores_sem_servico`) |
| `GET` | `/prestadores/experientes` | Não | Lista prestadores com mais de 3 anos de experiência e resumo dos seus serviços |
| `GET` | `/prestadores/categoria/:categoria` | Não | Consulta prestadores por ID ou nome da categoria |
| `GET` | `/prestadores/servico/:servico` | Não | Consulta prestadores por ID ou nome do serviço |
| `GET` | `/prestadores/:codigo` | Não | Busca prestador por `codigo_prestador` |
| `POST` | `/prestadores` | Sim | Cadastra prestador (`nome_prestador`, `tempo_experiencia`, `id_categoria`) |
| `POST` | `/prestadores/com-servico` | Sim | Cadastra prestador + serviço via `sp_cadastrar_prestador_com_servico` |
| `PUT` | `/prestadores/:codigo` | Sim | Atualiza prestador (trigger recalcula `vlr_servico` se experiência mudar) |
| `DELETE` | `/prestadores/:codigo` | Sim | Remove prestador e serviços vinculados |

### Serviços

| Método | Rota | Auth | Descrição |
| --- | --- | --- | --- |
| `GET` | `/servicos` | Não | Lista todos os serviços |
| `GET` | `/servicos/catalogo` | Não | Consulta catálogo completo de serviços com prestador e categoria |
| `GET` | `/servicos/filtrar` | Não | Filtra serviços via `sp_buscar_servicos_filtrados` (`?categoria=&valorMaximo=&experienciaMinima=`) |
| `GET` | `/servicos/:id` | Não | Busca serviço por `id_servico` |
| `POST` | `/servicos` | Sim | Cadastra serviço (`nome_servico`, `codigo_prestador`) com `vlr_servico` calculado pelo trigger |
| `PUT` | `/servicos/:id` | Sim | Atualiza serviço e recalcula `vlr_servico` |
| `DELETE` | `/servicos/:id` | Sim | Remove serviço |
