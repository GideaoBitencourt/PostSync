# PostSync

O PostSync é uma plataforma para apoiar a operação de postos de combustível e o relacionamento com clientes. O projeto reúne uma aplicação web em Angular e uma API em Node.js para recursos de inteligência artificial.

## Funcionalidades

- Página inicial com apresentação da plataforma e planos.
- Cadastro e login de clientes.
- Painel do frentista para acompanhar o estado das bombas e registrar abastecimentos.
- Área do cliente com perfil, pontos, ofertas e códigos de desconto.
- Assistente de IA para dúvidas sobre a operação do posto e suporte ao cliente.
- Validação de ofertas e códigos pelo backend.

## Tecnologias

- Angular 20 e TypeScript
- Node.js e Express
- Google Gemini, pela biblioteca `@google/genai`
- Supabase Auth e banco de dados

## Requisitos

- Node.js e npm
- Uma chave de API do Gemini para executar o backend
- Projeto Supabase configurado para autenticação e acesso ao banco

## Executar localmente

### 1. Instalar dependências do frontend

Na pasta raiz do projeto:

```bash
npm install
```

### 2. Configurar o backend

Em outro terminal:

```bash
cd backend
npm install
```

Crie o arquivo local de ambiente a partir do exemplo:

```bash
cp .env.example .env
```

No PowerShell do Windows, use:

```powershell
Copy-Item .env.example .env
```

Abra `backend/.env` e informe sua chave do Gemini em `GEMINI_API_KEY`. Esse arquivo é ignorado pelo Git e não deve ser enviado ao GitHub.

Inicie a API:

```bash
npm start
```

Por padrão, ela ficará disponível em `http://localhost:3000`.

### 3. Iniciar o frontend

Em outro terminal, na pasta raiz:

```bash
npm start
```

Abra `http://localhost:4200/post-sync`.

> O serviço Angular e o backend são processos separados; mantenha os dois terminais ativos enquanto usar a aplicação localmente.

### Conectar o frontend ao backend local

O serviço Angular que chama a API do cliente usa atualmente a URL hospedada no Render, definida em `src/app/components/cliente-ia.service.ts` na constante `API_BASE`. Para testar essas chamadas contra o backend local, altere temporariamente o valor para:

```ts
const API_BASE = 'http://localhost:3000/api';
```

## Variáveis de ambiente do backend

O arquivo `backend/.env.example` lista os valores esperados:

| Variável | Obrigatória | Descrição |
| --- | --- | --- |
| `GEMINI_API_KEY` | Sim | Chave privada usada pelo backend para chamar a API do Gemini. |
| `GEMINI_MODEL` | Não | Modelo Gemini. O padrão atual é `gemini-3.5-flash`. |
| `PORT` | Não | Porta HTTP do backend. O padrão local é `3000`; serviços de hospedagem podem definir esse valor. |
| `FRONTEND_ORIGIN` | Não | Origem permitida pelo CORS. O padrão local é `http://localhost:4200`. |

Não coloque `GEMINI_API_KEY` no código do Angular nem em variáveis com prefixo `NG_APP` ou `VITE_`, porque essas variáveis podem ser incluídas no JavaScript público do site.

## Supabase

A conexão do frontend é definida em `src/app/auth/supabase.ts`. Configure a URL do projeto e uma chave **publishable**. Essa chave pode ser usada no navegador, mas o acesso aos dados precisa estar protegido por políticas RLS no Supabase. Nunca use uma chave `secret` ou `service_role` no frontend nem a envie ao GitHub.

## API do backend

| Método | Rota | Uso |
| --- | --- | --- |
| `GET` | `/api/saude` | Verifica se a API está respondendo e informa o modelo configurado. |
| `POST` | `/api/assistente` | Consulta o assistente de operação. |
| `POST` | `/api/oferta` | Gera uma oferta para o perfil de um cliente. |
| `POST` | `/api/oferta/validar` | Valida um código de oferta. |
| `POST` | `/api/suporte` | Envia uma mensagem ao assistente de suporte do cliente. |

## Deploy

O frontend e o backend podem ser hospedados separadamente:

- **Frontend:** publique a aplicação Angular em um serviço de hospedagem estática, como Vercel.
- **Backend:** crie um serviço Node.js apontando para a pasta `backend`, com `npm install` como comando de instalação e `npm start` como comando de início.
- **Variáveis do backend:** configure `GEMINI_API_KEY`, `GEMINI_MODEL` e `FRONTEND_ORIGIN` no painel do serviço de hospedagem. Use como `FRONTEND_ORIGIN` a origem pública do frontend.
- **URL da API:** atualize `API_BASE` em `src/app/components/cliente-ia.service.ts` para a URL pública do backend, terminando em `/api`.

## Segurança

- Nunca versione arquivos `.env` ou chaves privadas.
- Mantenha a chave do Gemini somente no backend.
- Use apenas chaves publishable no frontend e mantenha as políticas RLS do Supabase habilitadas e revisadas.
- Antes de publicar alterações, confirme que `.env` não aparece entre os arquivos preparados para commit.
