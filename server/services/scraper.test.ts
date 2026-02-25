import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { ScraperBB } from "./scraper";
import * as db from "../db";

// Mock do módulo db
vi.mock("../db", () => ({
  getLicitacaoByNumero: vi.fn(),
  createScrapingLog: vi.fn(),
  updateLicitacao: vi.fn(),
  createMensagensChat: vi.fn(),
}));

// Mock do puppeteer
vi.mock("puppeteer", () => ({
  default: {
    launch: vi.fn(),
  },
}));

describe("ScraperBB", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("executarScrapingCompleto", () => {
    it("deve retornar erro quando licitação não existe no banco", async () => {
      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(undefined);

      const resultado = await ScraperBB.executarScrapingCompleto("1064141");

      expect(resultado.sucesso).toBe(false);
      expect(resultado.erro).toContain("não encontrada");
    });

    it("deve criar log de erro quando scraping falha", async () => {
      const mockLicitacao = {
        id: 1,
        numeroLicitacao: "1064141",
        status: "ativa" as const,
        ultimaAtualizacao: new Date(),
        proximoScrapingAgendado: null,
        totalMensagens: 0,
        novasMensagens: 0,
        criadoEm: new Date(),
        atualizadoEm: new Date(),
      };

      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(mockLicitacao);
      vi.mocked(db.createScrapingLog).mockResolvedValueOnce({ insertedId: 1 } as any);

      const resultado = await ScraperBB.executarScrapingCompleto("1064141");

      expect(resultado.sucesso).toBe(false);
      expect(vi.mocked(db.createScrapingLog)).toHaveBeenCalled();
    });

    it("deve retornar sucesso com zero mensagens quando scraping retorna vazio", async () => {
      const mockLicitacao = {
        id: 1,
        numeroLicitacao: "1064141",
        status: "ativa" as const,
        ultimaAtualizacao: new Date(),
        proximoScrapingAgendado: null,
        totalMensagens: 0,
        novasMensagens: 0,
        criadoEm: new Date(),
        atualizadoEm: new Date(),
      };

      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(mockLicitacao);
      vi.mocked(db.createScrapingLog).mockResolvedValueOnce({ insertedId: 1 } as any);
      vi.mocked(db.createMensagensChat).mockResolvedValueOnce({ insertedId: null } as any);
      vi.mocked(db.updateLicitacao).mockResolvedValueOnce({} as any);

      // Mock do scraperBB para retornar array vazio
      const scraperSpy = vi.spyOn(ScraperBB, "scraperBB" as any).mockResolvedValueOnce([]);

      const resultado = await ScraperBB.executarScrapingCompleto("1064141");

      expect(resultado.sucesso).toBe(true);
      expect(resultado.totalMensagens).toBe(0);
      expect(resultado.novasMensagens).toBe(0);

      scraperSpy.mockRestore();
    });

    it("deve processar mensagens com hash único", async () => {
      const mockLicitacao = {
        id: 1,
        numeroLicitacao: "1064141",
        status: "ativa" as const,
        ultimaAtualizacao: new Date(),
        proximoScrapingAgendado: null,
        totalMensagens: 0,
        novasMensagens: 0,
        criadoEm: new Date(),
        atualizadoEm: new Date(),
      };

      const mockMensagens = [
        {
          data_hora: "24/02/2026 14:30",
          participante: "Participante A",
          mensagem: "Olá, tudo bem?",
        },
        {
          data_hora: "24/02/2026 14:35",
          participante: "Participante B",
          mensagem: "Tudo certo!",
        },
      ];

      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(mockLicitacao);
      vi.mocked(db.createScrapingLog).mockResolvedValueOnce({ insertedId: 1 } as any);
      vi.mocked(db.createMensagensChat).mockResolvedValueOnce({ insertedId: 1 } as any);
      vi.mocked(db.updateLicitacao).mockResolvedValueOnce({} as any);

      const scraperSpy = vi.spyOn(ScraperBB, "scraperBB" as any).mockResolvedValueOnce(mockMensagens);

      const resultado = await ScraperBB.executarScrapingCompleto("1064141");

      expect(resultado.sucesso).toBe(true);
      expect(resultado.totalMensagens).toBe(2);
      expect(resultado.novasMensagens).toBe(2);

      // Verificar que createMensagensChat foi chamado com as mensagens processadas
      const callArgs = vi.mocked(db.createMensagensChat).mock.calls[0];
      expect(callArgs[0]).toHaveLength(2);
      expect(callArgs[0][0]).toHaveProperty("hash");
      expect(callArgs[0][0].hash).toBeDefined();

      scraperSpy.mockRestore();
    });
  });
});
