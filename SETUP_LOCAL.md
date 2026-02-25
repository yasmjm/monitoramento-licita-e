# Guia de Instalação e Execução Local - BB Licitações Monitor

Este guia fornece instruções passo a passo para executar o projeto BB Licitações Monitor em sua máquina local.

## Pré-requisitos

Antes de começar, certifique-se de ter instalado:

- **Node.js** (versão 18 ou superior) - [Download](https://nodejs.org/)
- **pnpm** (gerenciador de pacotes) - Instale com: `npm install -g pnpm`
- **MySQL** ou **MariaDB** (versão 5.7 ou superior) - [Download](https://www.mysql.com/downloads/)
- **Git** (opcional, para clonar o repositório) - [Download](https://git-scm.com/)

## Passo 1: Clonar ou Baixar o Projeto

### Opção A: Clonar via Git
```bash
git clone <seu-repositorio-url> bb-licitacoes-monitor
cd bb-licitacoes-monitor
```

### Opção B: Baixar como ZIP
1. Baixe o projeto como ZIP
2. Extraia em uma pasta de sua escolha
3. Abra o terminal e navegue até a pasta

## Passo 2: Instalar Dependências

```bash
pnpm install
```

Este comando instalará todas as dependências necessárias, incluindo:
- Express (backend)
- React 19 (frontend)
- tRPC (comunicação cliente-servidor)
- Puppeteer (scraping)
- node-cron (agendamento)
- Drizzle ORM (banco de dados)

## Passo 3: Configurar Banco de Dados

### 3.1 Criar Banco de Dados MySQL

Abra seu cliente MySQL (MySQL Workbench, phpMyAdmin, ou linha de comando) e execute:

```sql
CREATE DATABASE bb_licitacoes_monitor CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
``` 

### 3.2 Configurar Variáveis de Ambiente

Crie um arquivo `.env.local` na raiz do projeto com as seguintes variáveis:

```env
# Banco de Dados
DATABASE_URL="mysql://usuario:senha@localhost:3306/bb_licitacoes_monitor"

# Autenticação (gere valores aleatórios seguros)
JWT_SECRET="sua-chave-secreta-aqui-minimo-32-caracteres"

# OAuth (use valores padrão para desenvolvimento local)
VITE_APP_ID="dev-app-id"
OAUTH_SERVER_URL="http://localhost:3000"
VITE_OAUTH_PORTAL_URL="http://localhost:3000/login"

# Proprietário
OWNER_NAME="Seu Nome"
OWNER_OPEN_ID="seu-open-id"

# APIs Manus (opcional para desenvolvimento local)
BUILT_IN_FORGE_API_URL="http://localhost:3000/api"
BUILT_IN_FORGE_API_KEY="dev-key"
VITE_FRONTEND_FORGE_API_URL="http://localhost:3000/api"
VITE_FRONTEND_FORGE_API_KEY="dev-key"

# Analytics (opcional)
VITE_ANALYTICS_ENDPOINT="http://localhost:3000/analytics"
VITE_ANALYTICS_WEBSITE_ID="dev-site-id"

# App
VITE_APP_TITLE="BB Licitações Monitor"
VITE_APP_LOGO="/logo.svg"
```

**Importante:** Substitua `usuario` e `senha` pelas credenciais do seu MySQL.

### 3.3 Executar Migrations do Banco de Dados

```bash
pnpm db:push
```

Este comando:
1. Gera as migrations baseadas no schema Drizzle
2. Aplica as migrations ao banco de dados
3. Cria as tabelas: `users`, `licitacoes`, `mensagensChat`, `scrapingLogs`

## Passo 4: Executar o Projeto em Desenvolvimento

### Opção A: Executar Tudo Junto (Recomendado)

```bash
pnpm dev
```

Este comando inicia:
- **Backend** (Express + tRPC) na porta 3000
- **Frontend** (Vite) também na porta 3000 (proxy automático)

### Opção B: Executar Separadamente (Para Debug)

Terminal 1 - Backend:
```bash
pnpm dev
```

Terminal 2 - Frontend (se necessário):
```bash
cd client
pnpm dev
```

## Passo 5: Acessar a Aplicação

Abra seu navegador e acesse:

```
http://localhost:3000
```

Você verá o dashboard do Monitor de Licitações BB.

## Passo 6: Testar a Funcionalidade

### Adicionar uma Licitação para Monitoramento

1. Na página inicial, você verá um campo "Número da licitação"
2. Digite um número de licitação válido (ex: `1064141`)
3. Clique em "Adicionar"
4. A licitação aparecerá na lista à esquerda
5. Clique em "Atualizar" para fazer scraping manual

### Executar Testes

```bash
pnpm test
```

Isso executará todos os testes unitários (17 testes no total).

## Estrutura do Projeto

```
bb-licitacoes-monitor/
├── client/                    # Frontend React
│   ├── src/
│   │   ├── pages/            # Páginas da aplicação
│   │   ├── components/       # Componentes React
│   │   └── lib/              # Utilitários e configurações
│   └── public/               # Arquivos estáticos
├── server/                    # Backend Express + tRPC
│   ├── services/             # Serviços (Scraper, Scheduler)
│   ├── routers/              # Procedures tRPC
│   ├── db.ts                 # Queries do banco de dados
│   └── _core/                # Configurações internas
├── drizzle/                   # Schema e migrations do banco
├── shared/                    # Tipos compartilhados
├── package.json              # Dependências do projeto
└── .env.local                # Variáveis de ambiente (não versionado)
```

## Troubleshooting

### Erro: "Cannot find module 'puppeteer'"
```bash
pnpm add puppeteer
```

### Erro: "Cannot connect to database"
- Verifique se MySQL está rodando
- Confirme as credenciais no `.env.local`
- Teste a conexão: `mysql -u usuario -p -h localhost`

### Erro: "Port 3000 already in use"
```bash
# Encontre o processo usando a porta
lsof -i :3000

# Mate o processo (macOS/Linux)
kill -9 <PID>

# Ou use uma porta diferente
PORT=3001 pnpm dev
```

### Scraping não está funcionando
- Verifique se o site do BB está acessível
- Confirme que o número da licitação é válido
- Verifique os logs do servidor para mensagens de erro
- O Puppeteer pode precisar de dependências do sistema (Chrome/Chromium)

### Banco de dados vazio após migrations
```bash
# Reexecute as migrations
pnpm db:push

# Verifique as tabelas criadas
mysql -u usuario -p bb_licitacoes_monitor -e "SHOW TABLES;"
```

## Desenvolvimento

### Adicionar Nova Funcionalidade

1. **Backend**: Adicione a procedure em `server/routers/licitacoes.ts`
2. **Banco de Dados**: Se precisar de nova tabela, edite `drizzle/schema.ts` e execute `pnpm db:push`
3. **Frontend**: Crie componente em `client/src/components/` e use `trpc` para chamar o backend
4. **Testes**: Adicione testes em `*.test.ts` e execute `pnpm test`

### Parar o Servidor

Pressione `Ctrl + C` no terminal onde o servidor está rodando.

## Próximas Etapas

Após ter o projeto rodando localmente:

1. **Configurar Agendamento**: O scraping automático roda a cada 5 minutos. Você pode ajustar em `server/services/scheduler.ts`
2. **Customizar Dashboard**: Edite cores e layout em `client/src/pages/Home.tsx` e `client/src/components/LicitacaoDetalhes.tsx`
3. **Adicionar Notificações**: Implemente alertas quando novas mensagens forem capturadas
4. **Deploy**: Quando estiver pronto, faça deploy em um servidor (Heroku, Railway, DigitalOcean, etc.)

## Suporte e Documentação

- **Documentação do Express**: https://expressjs.com/
- **Documentação do tRPC**: https://trpc.io/
- **Documentação do React**: https://react.dev/
- **Documentação do Puppeteer**: https://pptr.dev/
- **Documentação do Drizzle ORM**: https://orm.drizzle.team/

## Licença

Este projeto é fornecido como está. Sinta-se livre para modificar e usar conforme necessário.
