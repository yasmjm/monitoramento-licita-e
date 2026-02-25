# BB Licitações Monitor - Guia Rápido de Execução Local

## ⚡ Início Rápido (5 minutos)

### 1. Pré-requisitos
- Node.js 18+ instalado
- MySQL/MariaDB rodando localmente
- pnpm instalado (`npm install -g pnpm`)

### 2. Clonar e Instalar
```bash
# Clonar o repositório
git clone <url-do-repositorio> bb-licitacoes-monitor
cd bb-licitacoes-monitor

# Instalar dependências
pnpm install
```

### 3. Configurar Banco de Dados

#### 3.1 Criar banco de dados
```bash
# Via MySQL CLI
mysql -u root -p

# Dentro do MySQL:
CREATE DATABASE bb_licitacoes_monitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
EXIT;
```

#### 3.2 Criar arquivo `.env.local`
Crie um arquivo chamado `.env.local` na raiz do projeto com:

```env
DATABASE_URL="mysql://root:sua_senha@localhost:3306/bb_licitacoes_monitor"
JWT_SECRET="sua-chave-super-secreta-minimo-32-caracteres-aleatorios"
VITE_APP_ID="dev-local"
OAUTH_SERVER_URL="http://localhost:3000"
VITE_OAUTH_PORTAL_URL="http://localhost:3000/login"
OWNER_NAME="Seu Nome"
OWNER_OPEN_ID="dev-user-123"
BUILT_IN_FORGE_API_URL="http://localhost:3000/api"
BUILT_IN_FORGE_API_KEY="dev-key"
VITE_FRONTEND_FORGE_API_URL="http://localhost:3000/api"
VITE_FRONTEND_FORGE_API_KEY="dev-key"
VITE_APP_TITLE="BB Licitações Monitor"
VITE_APP_LOGO="/logo.svg"
```

#### 3.3 Executar migrations
```bash
pnpm db:push
```

### 4. Iniciar o Servidor
```bash
pnpm dev
```

Acesse: **http://localhost:3000**

## 📋 Estrutura de Pastas

```
├── client/              # Frontend React
│   └── src/
│       ├── pages/       # Home.tsx (dashboard principal)
│       └── components/  # LicitacaoDetalhes.tsx (detalhes)
├── server/              # Backend Express + tRPC
│   ├── services/        # scraper.ts, scheduler.ts
│   └── routers/         # licitacoes.ts (procedures)
├── drizzle/             # Schema do banco
└── SETUP_LOCAL.md       # Guia detalhado
```

##  Funcionalidades Principais

| Funcionalidade | Descrição |
|---|---|
| **Adicionar Licitação** | Monitore novas licitações do BB |
| **Scraping Automático** | Executa a cada 5 minutos |
| **Refresh Manual** | Botão para atualizar sob demanda |
| **Filtros** | Por participante, conteúdo, data |
| **Histórico** | Visualize todas as mensagens capturadas |
| **Status em Tempo Real** | Indicadores de sucesso/erro |

## 🧪 Testes

```bash
# Executar todos os testes
pnpm test

# Resultado esperado: 17 testes passando
```

## 🔧 Troubleshooting Rápido

| Problema | Solução |
|---|---|
| Porta 3000 em uso | `PORT=3001 pnpm dev` |
| Erro de conexão MySQL | Verifique credenciais em `.env.local` |
| Puppeteer não instala | `pnpm add puppeteer --force` |
| Banco vazio | Execute `pnpm db:push` novamente |

## 📚 Próximos Passos

1. **Testar Scraping**: Adicione uma licitação e clique em "Atualizar"
2. **Explorar Código**: Veja `server/routers/licitacoes.ts` para procedures
3. **Customizar**: Edite `client/src/pages/Home.tsx` para mudar o visual
4. **Deploy**: Veja `SETUP_LOCAL.md` para instruções de produção

## 📖 Documentação Completa

Para instruções detalhadas, veja: **[SETUP_LOCAL.md](./SETUP_LOCAL.md)**

## ❓ Dúvidas Comuns

**P: Posso usar SQLite em vez de MySQL?**
R: Sim, mas precisará ajustar `DATABASE_URL` e instalar `better-sqlite3`.

**P: Como mudar a frequência de scraping?**
R: Edite `server/services/scheduler.ts` e altere `'*/5 * * * *'` (cron expression).

**P: Posso fazer deploy disso?**
R: Sim! Use Railway, Render, Heroku ou qualquer plataforma Node.js.

---

**Pronto para começar?** Execute `pnpm dev` e acesse http://localhost:3000 🚀
