# BB Licitações Monitor - TODO

## Banco de Dados
- [x] Criar tabelas: licitacoes, mensagens_chat, scraping_logs
- [x] Configurar relações entre tabelas
- [x] Executar migrations com drizzle-kit

## Backend - Integração Puppeteer
- [x] Copiar script bb.js para server/services/scraper.ts
- [x] Criar serviço de scraping com tratamento de erros
- [x] Implementar fila de execução de scraping
- [x] Criar sistema de agendamento com node-cron

## Backend - tRPC Procedures
- [x] Criar procedure para listar licitações monitoradas
- [x] Criar procedure para adicionar nova licitação ao monitoramento
- [x] Criar procedure para remover licitação do monitoramento
- [x] Criar procedure para obter histórico de mensagens de uma licitação
- [x] Criar procedure para executar scraping manual (refresh)
- [x] Criar procedure para buscar/filtrar mensagens
- [x] Criar procedure para obter status de scraping

## Frontend - Componentes Base
- [x] Estruturar layout do dashboard com sidebar
- [x] Criar componente de lista de licitações
- [x] Criar componente de visualização de mensagens
- [x] Criar componente de filtros e busca

## Frontend - Funcionalidades
- [x] Implementar adição de nova licitação
- [x] Implementar remoção de licitação
- [x] Implementar refresh manual de licitação
- [x] Implementar visualização de histórico de mensagens
- [x] Implementar filtros por participante, data e conteúdo
- [x] Implementar indicadores visuais de status e novas mensagens
- [x] Implementar atualização em tempo real (polling ou WebSocket)

## Testes
- [x] Testes unitários para serviço de scraping
- [x] Testes para procedures tRPC
- [ ] Testes para componentes React

## Deploy
- [ ] Criar checkpoint final
- [ ] Validar integração completa
