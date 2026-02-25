import puppeteer, { type Browser } from 'puppeteer';
import crypto from 'crypto';
import { createMensagensChat, createScrapingLog, getLicitacaoByNumero, updateLicitacao } from '../db';
import type { InsertMensagemChat } from '../../drizzle/schema';

interface MensagemScraped {
  data_hora: string;
  participante: string;
  mensagem: string;
}

/**
 * Serviço de scraping de licitações do BB
 * Integra o script Puppeteer existente com tratamento de erros e logging
 */
export class ScraperBB {
  private static readonly TIMEOUT = 40000;
  private static readonly WAIT_UNTIL = 'networkidle2';

  /**
   * Executa o scraping de uma licitação
   */
  static async scraperBB(numeroLicitacao: string): Promise<MensagemScraped[] | null> {
    let browser: Browser | null = null;

    try {
      console.log(` [BB] Acessando licitação: ${numeroLicitacao}`);

      browser = await puppeteer.launch({
        headless: true,
        args: ['--no-sandbox', '--disable-setuid-sandbox'],
      });

      const page = await browser.newPage();
      await page.setUserAgent(
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
      );

      await page.goto(
        `https://licitacoes-e2.bb.com.br/aop-inter-estatico/pesquisar-processo-publico/${numeroLicitacao}/lotes/0`,
        { timeout: this.TIMEOUT, waitUntil: this.WAIT_UNTIL }
      );

      const selectorMensagens = 'button[aria-label="Histórico de Mensagens"]';
      await page.waitForSelector(selectorMensagens, { visible: true, timeout: 15000 });
      await page.evaluate((sel: string) => (document.querySelector(sel) as HTMLButtonElement)?.click(), selectorMensagens);

      await page.waitForSelector('table.bb-table tbody tr', { visible: true, timeout: 15000 });

      const data = await page.evaluate(() => {
        const rows = Array.from(document.querySelectorAll('table.bb-table tbody tr'));
        return rows.map((row: Element) => {
          const columns = (row as HTMLTableRowElement).querySelectorAll('td');
          return {
            data_hora: `${(columns[0] as HTMLTableCellElement)?.innerText.trim()} ${(columns[1] as HTMLTableCellElement)?.innerText.trim()}`,
            participante: (columns[2] as HTMLTableCellElement)?.innerText.trim() || '',
            mensagem: (columns[3] as HTMLTableCellElement)?.innerText.trim() || '',
          };
        });
      });

      await browser.close();
      return data;
    } catch (error) {
      console.error('❌ [BB] Erro:', error instanceof Error ? error.message : String(error));
      if (browser) {
        try {
          await browser.close();
        } catch (closeError) {
          console.error('Erro ao fechar browser:', closeError);
        }
      }
      return null;
    }
  }

  /**
   * Executa o scraping e salva as mensagens no banco de dados
   */
  static async executarScrapingCompleto(numeroLicitacao: string): Promise<{
    sucesso: boolean;
    totalMensagens: number;
    novasMensagens: number;
    erro?: string;
  }> {
    const inicioExecucao = Date.now();

    try {
      const licitacao = await getLicitacaoByNumero(numeroLicitacao);
      if (!licitacao) {
        throw new Error(`Licitação ${numeroLicitacao} não encontrada no banco de dados`);
      }

      await createScrapingLog({
        licitacaoId: licitacao.id,
        status: 'em_progresso',
      });

      const mensagens = await this.scraperBB(numeroLicitacao);

      if (!mensagens) {
        throw new Error('Falha ao fazer scraping da licitação');
      }

      const mensagensProcessadas: InsertMensagemChat[] = mensagens
        .filter((msg) => msg.data_hora && msg.participante && msg.mensagem)
        .map((msg) => {
          const hash = crypto
            .createHash('sha256')
            .update(`${msg.data_hora}${msg.participante}${msg.mensagem}`)
            .digest('hex');

          let dataHoraConvertida: Date;

          try {
            const [data, hora] = msg.data_hora.split(' ');
            const [dia, mes, ano] = data.split('/');
            const dataISO = `${ano}-${mes}-${dia}T${hora}:00`;
            dataHoraConvertida = new Date(dataISO);

            if (isNaN(dataHoraConvertida.getTime())) {
              throw new Error('Data inválida');
            }
          } catch {
            console.warn(` [BB] Data inválida encontrada: ${msg.data_hora}`);
            dataHoraConvertida = new Date();
          }

          return {
            licitacaoId: licitacao.id,
            dataHora: dataHoraConvertida,
            participante: msg.participante,
            mensagem: msg.mensagem,
            hash,
          };
        });

      const novasMensagens = mensagensProcessadas.length;

      if (mensagensProcessadas.length > 0) {
        await createMensagensChat(mensagensProcessadas);
      }

      const tempoExecucao = Date.now() - inicioExecucao;
      await updateLicitacao(licitacao.id, {
        ultimaAtualizacao: new Date(),
        totalMensagens: licitacao.totalMensagens + novasMensagens,
        novasMensagens: novasMensagens > 0 ? novasMensagens : 0,
        proximoScrapingAgendado: new Date(Date.now() + 5 * 60 * 1000),
      });

      await createScrapingLog({
        licitacaoId: licitacao.id,
        status: 'sucesso',
        mensagensCapturadasCount: mensagensProcessadas.length,
        mensagensNovasCount: novasMensagens,
        tempoExecucao,
        iniciadoEm: new Date(inicioExecucao),
        finalizadoEm: new Date(),
      });

      console.log(
        ` [BB] Scraping concluído: ${mensagensProcessadas.length} mensagens capturadas em ${tempoExecucao}ms`
      );

      return {
        sucesso: true,
        totalMensagens: mensagensProcessadas.length,
        novasMensagens,
      };
    } catch (error) {
      const tempoExecucao = Date.now() - inicioExecucao;
      const errorMessage = error instanceof Error ? error.message : String(error);

      const licitacao = await getLicitacaoByNumero(numeroLicitacao);
      if (licitacao) {
        await createScrapingLog({
          licitacaoId: licitacao.id,
          status: 'erro',
          erroMensagem: errorMessage,
          tempoExecucao,
          iniciadoEm: new Date(inicioExecucao),
          finalizadoEm: new Date(),
        });
      }

      console.error(`❌ [BB] Erro no scraping: ${errorMessage}`);

      return {
        sucesso: false,
        totalMensagens: 0,
        novasMensagens: 0,
        erro: errorMessage,
      };
    }
  }
}