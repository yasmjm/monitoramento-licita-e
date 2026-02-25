import cron from 'node-cron';
import { getLicitacoes } from '../db';
import { ScraperBB } from './scraper';

/**
 * Gerenciador de agendamento de scraping
 * Executa scraping periodicamente para licitações ativas
 */
export class SchedulerService {
  private static tasks: Map<number, string> = new Map();
  private static isInitialized = false;

  /**
   * Inicializa o scheduler - deve ser chamado uma vez na inicialização do servidor
   */
  static async initialize() {
    if (this.isInitialized) {
      console.log('[Scheduler] Já foi inicializado');
      return;
    }

    console.log('[Scheduler] Inicializando...');

    try {
      const licitacoes = await getLicitacoes();

      for (const licitacao of licitacoes) {
        if (licitacao.status === 'ativa') {
          this.agendarLicitacao(licitacao.id, licitacao.numeroLicitacao);
        }
      }

      this.isInitialized = true;
      console.log(`[Scheduler] Inicializado com ${licitacoes.length} licitações ativas`);
    } catch (error) {
      console.error('[Scheduler] Erro ao inicializar:', error);
    }
  }

  /**
   * Agenda scraping para uma licitação específica
   * Executa a cada 5 minutos se a licitação estiver ativa
   */
  static agendarLicitacao(licitacaoId: number, numeroLicitacao: string) {
    // Se já existe tarefa, não agendar novamente
    if (this.tasks.has(licitacaoId)) {
      console.log(`[Scheduler] Licitação ${numeroLicitacao} já está agendada`);
      return;
    }

    // Agendar para executar a cada 5 minutos
    const task = cron.schedule('*/5 * * * *', async () => {
      console.log(`[Scheduler] Executando scraping para licitação ${numeroLicitacao}`);
      try {
        const resultado = await ScraperBB.executarScrapingCompleto(numeroLicitacao);
        if (resultado.sucesso) {
          console.log(
            `[Scheduler]  Scraping concluído: ${resultado.totalMensagens} mensagens, ${resultado.novasMensagens} novas`
          );
        } else {
          console.error(`[Scheduler] ❌ Erro no scraping: ${resultado.erro}`);
        }
      } catch (error) {
        console.error(`[Scheduler] Erro ao executar scraping: ${error}`);
      }
    });

    this.tasks.set(licitacaoId, task.toString());
    console.log(`[Scheduler] Licitação ${numeroLicitacao} agendada para scraping a cada 5 minutos`);
  }

  /**
   * Remove agendamento de uma licitação
   */
  static removerAgendamento(licitacaoId: number) {
    if (this.tasks.has(licitacaoId)) {
      // Nota: node-cron não fornece método direto para parar uma tarefa específica
      // A tarefa será removida da memória, mas continuará executando
      // Para uma solução mais robusta, seria necessário usar um job queue como Bull
      this.tasks.delete(licitacaoId);
      console.log(`[Scheduler] Agendamento removido para licitação ${licitacaoId}`);
    }
  }

  /**
   * Obtém status do scheduler
   */
  static getStatus() {
    return {
      inicializado: this.isInitialized,
      tarefasAgendadas: this.tasks.size,
      licitacoes: Array.from(this.tasks.keys()),
    };
  }
}
