import { describe, it, expect, vi, beforeEach } from "vitest";
import { licatacoesRouter } from "./licitacoes";
import * as db from "../db";
import * as scraper from "../services/scraper";
import * as scheduler from "../services/scheduler";
import type { TrpcContext } from "../_core/context";

// Mock dos módulos
vi.mock("../db");
vi.mock("../services/scraper");
vi.mock("../services/scheduler");

describe("Licitações Router", () => {
  let ctx: TrpcContext;

  beforeEach(() => {
    vi.clearAllMocks();

    ctx = {
      user: null,
      req: { protocol: "https", headers: {} } as any,
      res: {} as any,
    };
  });

  describe("listar", () => {
    it("deve retornar lista de licitações", async () => {
      const mockLicitacoes = [
        {
          id: 1,
          numeroLicitacao: "1064141",
          status: "ativa" as const,
          ultimaAtualizacao: new Date(),
          proximoScrapingAgendado: null,
          totalMensagens: 5,
          novasMensagens: 0,
          criadoEm: new Date(),
          atualizadoEm: new Date(),
        },
      ];

      vi.mocked(db.getLicitacoes).mockResolvedValueOnce(mockLicitacoes);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.listar();

      expect(resultado).toEqual(mockLicitacoes);
      expect(vi.mocked(db.getLicitacoes)).toHaveBeenCalled();
    });

    it("deve retornar array vazio quando não há licitações", async () => {
      vi.mocked(db.getLicitacoes).mockResolvedValueOnce([]);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.listar();

      expect(resultado).toEqual([]);
    });
  });

  describe("obter", () => {
    it("deve retornar licitação existente", async () => {
      const mockLicitacao = {
        id: 1,
        numeroLicitacao: "1064141",
        status: "ativa" as const,
        ultimaAtualizacao: new Date(),
        proximoScrapingAgendado: null,
        totalMensagens: 5,
        novasMensagens: 0,
        criadoEm: new Date(),
        atualizadoEm: new Date(),
      };

      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(mockLicitacao);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.obter({ numeroLicitacao: "1064141" });

      expect(resultado).toEqual(mockLicitacao);
    });

    it("deve lançar erro quando licitação não existe", async () => {
      vi.mocked(db.getLicitacaoByNumero).mockResolvedValueOnce(undefined);

      const caller = licatacoesRouter.createCaller(ctx);

      try {
        await caller.obter({ numeroLicitacao: "9999999" });
        expect.fail("Deveria ter lançado erro");
      } catch (error: any) {
        expect(error.code).toBe("NOT_FOUND");
      }
    });
  });

  describe("adicionar", () => {
    it("deve adicionar nova licitação com sucesso", async () => {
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

      vi.mocked(db.getLicitacaoByNumero)
        .mockResolvedValueOnce(undefined) // Primeira chamada: verificar se existe
        .mockResolvedValueOnce(mockLicitacao); // Segunda chamada: após criar

      vi.mocked(db.createLicitacao).mockResolvedValueOnce({ insertedId: 1 } as any);
      vi.mocked(scheduler.SchedulerService.agendarLicitacao).mockImplementation(() => {});

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.adicionar({ numeroLicitacao: "1064141" });

      expect(resultado.sucesso).toBe(true);
      expect(vi.mocked(db.createLicitacao)).toHaveBeenCalledWith("1064141");
      expect(vi.mocked(scheduler.SchedulerService.agendarLicitacao)).toHaveBeenCalled();
    });

    it("deve lançar erro quando licitação já existe", async () => {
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

      const caller = licatacoesRouter.createCaller(ctx);

      try {
        await caller.adicionar({ numeroLicitacao: "1064141" });
        expect.fail("Deveria ter lançado erro");
      } catch (error: any) {
        expect(error.code).toBe("CONFLICT");
      }
    });
  });

  describe("remover", () => {
    it("deve remover licitação com sucesso", async () => {
      vi.mocked(db.deleteLicitacao).mockResolvedValueOnce({} as any);
      vi.mocked(scheduler.SchedulerService.removerAgendamento).mockImplementation(() => {});

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.remover({ id: 1 });

      expect(resultado.sucesso).toBe(true);
      expect(vi.mocked(db.deleteLicitacao)).toHaveBeenCalledWith(1);
      expect(vi.mocked(scheduler.SchedulerService.removerAgendamento)).toHaveBeenCalledWith(1);
    });
  });

  describe("refresh", () => {
    it("deve executar scraping com sucesso", async () => {
      const mockResultado = {
        sucesso: true,
        totalMensagens: 3,
        novasMensagens: 2,
      };

      vi.mocked(scraper.ScraperBB.executarScrapingCompleto).mockResolvedValueOnce(mockResultado);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.refresh({ numeroLicitacao: "1064141" });

      expect(resultado.sucesso).toBe(true);
      expect(resultado.totalMensagens).toBe(3);
      expect(resultado.novasMensagens).toBe(2);
    });

    it("deve lançar erro quando scraping falha", async () => {
      const mockResultado = {
        sucesso: false,
        totalMensagens: 0,
        novasMensagens: 0,
        erro: "Erro ao acessar página",
      };

      vi.mocked(scraper.ScraperBB.executarScrapingCompleto).mockResolvedValueOnce(mockResultado);

      const caller = licatacoesRouter.createCaller(ctx);

      try {
        await caller.refresh({ numeroLicitacao: "1064141" });
        expect.fail("Deveria ter lançado erro");
      } catch (error: any) {
        expect(error.code).toBe("INTERNAL_SERVER_ERROR");
      }
    });
  });

  describe("mensagens", () => {
    it("deve retornar mensagens de uma licitação", async () => {
      const mockMensagens = [
        {
          id: 1,
          licitacaoId: 1,
          dataHora: new Date(),
          participante: "Participante A",
          mensagem: "Olá",
          hash: "abc123",
          criadoEm: new Date(),
        },
      ];

      vi.mocked(db.getMensagensLicitacao).mockResolvedValueOnce(mockMensagens);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.mensagens({ licitacaoId: 1 });

      expect(resultado).toEqual(mockMensagens);
      expect(vi.mocked(db.getMensagensLicitacao)).toHaveBeenCalledWith(1, 100, 0);
    });

    it("deve respeitar limit e offset", async () => {
      vi.mocked(db.getMensagensLicitacao).mockResolvedValueOnce([]);

      const caller = licatacoesRouter.createCaller(ctx);
      await caller.mensagens({ licitacaoId: 1, limit: 50, offset: 100 });

      expect(vi.mocked(db.getMensagensLicitacao)).toHaveBeenCalledWith(1, 50, 100);
    });
  });

  describe("statusScheduler", () => {
    it("deve retornar status do scheduler", async () => {
      const mockStatus = {
        inicializado: true,
        tarefasAgendadas: 2,
        licitacoes: [1, 2],
      };

      vi.mocked(scheduler.SchedulerService.getStatus).mockReturnValueOnce(mockStatus);

      const caller = licatacoesRouter.createCaller(ctx);
      const resultado = await caller.statusScheduler();

      expect(resultado).toEqual(mockStatus);
    });
  });
});
