import { z } from 'zod';
import { publicProcedure, router } from '../_core/trpc';
import {
  getLicitacoes,
  getLicitacaoByNumero,
  createLicitacao,
  updateLicitacao,
  deleteLicitacao,
  getMensagensLicitacao,
  getUltimoScrapingLog,
} from '../db';
import { ScraperBB } from '../services/scraper';
import { SchedulerService } from '../services/scheduler';
import { TRPCError } from '@trpc/server';

export const licatacoesRouter = router({
  /**
   * Listar todas as licitações monitoradas
   */
  listar: publicProcedure.query(async () => {
    try {
      const licitacoes = await getLicitacoes();
      return licitacoes;
    } catch (error) {
      console.error('Erro ao listar licitações:', error);
      throw new TRPCError({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'Erro ao listar licitações',
      });
    }
  }),

  /**
   * Obter detalhes de uma licitação específica
   */
  obter: publicProcedure
    .input(z.object({ numeroLicitacao: z.string().min(1) }))
    .query(async ({ input }) => {
      try {
        const licitacao = await getLicitacaoByNumero(input.numeroLicitacao);
        if (!licitacao) {
          throw new TRPCError({
            code: 'NOT_FOUND',
            message: 'Licitação não encontrada',
          });
        }
        return licitacao;
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Erro ao obter licitação:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao obter licitação',
        });
      }
    }),

  /**
   * Adicionar nova licitação ao monitoramento
   */
  adicionar: publicProcedure
    .input(z.object({ numeroLicitacao: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        // Verificar se já existe
        const existente = await getLicitacaoByNumero(input.numeroLicitacao);
        if (existente) {
          throw new TRPCError({
            code: 'CONFLICT',
            message: 'Licitação já está sendo monitorada',
          });
        }

        // Criar licitação
        await createLicitacao(input.numeroLicitacao);

        // Agendar scraping
        const licitacao = await getLicitacaoByNumero(input.numeroLicitacao);
        if (licitacao) {
          SchedulerService.agendarLicitacao(licitacao.id, input.numeroLicitacao);
        }

        return {
          sucesso: true,
          mensagem: 'Licitação adicionada ao monitoramento',
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Erro ao adicionar licitação:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao adicionar licitação',
        });
      }
    }),

  /**
   * Remover licitação do monitoramento
   */
  remover: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ input }) => {
      try {
        await deleteLicitacao(input.id);
        SchedulerService.removerAgendamento(input.id);

        return {
          sucesso: true,
          mensagem: 'Licitação removida do monitoramento',
        };
      } catch (error) {
        console.error('Erro ao remover licitação:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao remover licitação',
        });
      }
    }),

  /**
   * Executar scraping manual (refresh) de uma licitação
   */
  refresh: publicProcedure
    .input(z.object({ numeroLicitacao: z.string().min(1) }))
    .mutation(async ({ input }) => {
      try {
        const resultado = await ScraperBB.executarScrapingCompleto(input.numeroLicitacao);

        if (!resultado.sucesso) {
          throw new TRPCError({
            code: 'INTERNAL_SERVER_ERROR',
            message: resultado.erro || 'Erro ao executar scraping',
          });
        }

        return {
          sucesso: true,
          totalMensagens: resultado.totalMensagens,
          novasMensagens: resultado.novasMensagens,
          mensagem: `${resultado.novasMensagens} novas mensagens capturadas`,
        };
      } catch (error) {
        if (error instanceof TRPCError) throw error;
        console.error('Erro ao executar refresh:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao executar scraping',
        });
      }
    }),

  /**
   * Obter histórico de mensagens de uma licitação
   */
  mensagens: publicProcedure
    .input(
      z.object({
        licitacaoId: z.number(),
        limit: z.number().default(100),
        offset: z.number().default(0),
      })
    )
    .query(async ({ input }) => {
      try {
        const mensagens = await getMensagensLicitacao(input.licitacaoId, input.limit, input.offset);
        return mensagens;
      } catch (error) {
        console.error('Erro ao obter mensagens:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao obter mensagens',
        });
      }
    }),

  /**
   * Obter último log de scraping de uma licitação
   */
  ultimoLog: publicProcedure
    .input(z.object({ licitacaoId: z.number() }))
    .query(async ({ input }) => {
      try {
        const log = await getUltimoScrapingLog(input.licitacaoId);
        return log || null;
      } catch (error) {
        console.error('Erro ao obter último log:', error);
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: 'Erro ao obter último log',
        });
      }
    }),

  /**
   * Obter status do scheduler
   */
  statusScheduler: publicProcedure.query(() => {
    return SchedulerService.getStatus();
  }),
});
