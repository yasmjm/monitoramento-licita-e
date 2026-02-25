import { int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Licitações monitoradas
 */
export const licitacoes = mysqlTable("licitacoes", {
  id: int("id").autoincrement().primaryKey(),
  numeroLicitacao: varchar("numeroLicitacao", { length: 64 }).notNull().unique(),
  status: mysqlEnum("status", ["ativa", "pausada", "finalizada"]).default("ativa").notNull(),
  ultimaAtualizacao: timestamp("ultimaAtualizacao").defaultNow().onUpdateNow().notNull(),
  proximoScrapingAgendado: timestamp("proximoScrapingAgendado"),
  totalMensagens: int("totalMensagens").default(0).notNull(),
  novasMensagens: int("novasMensagens").default(0).notNull(),
  criadoEm: timestamp("criadoEm").defaultNow().notNull(),
  atualizadoEm: timestamp("atualizadoEm").defaultNow().onUpdateNow().notNull(),
});

export type Licitacao = typeof licitacoes.$inferSelect;
export type InsertLicitacao = typeof licitacoes.$inferInsert;

/**
 * Mensagens do chat de licitações
 */
export const mensagensChat = mysqlTable("mensagensChat", {
  id: int("id").autoincrement().primaryKey(),
  licitacaoId: int("licitacaoId").notNull().references(() => licitacoes.id, { onDelete: "cascade" }),
  dataHora: timestamp("dataHora").notNull(),
  participante: varchar("participante", { length: 255 }).notNull(),
  mensagem: text("mensagem").notNull(),
  hash: varchar("hash", { length: 64 }).notNull().unique(),
  criadoEm: timestamp("criadoEm").defaultNow().notNull(),
});

export type MensagemChat = typeof mensagensChat.$inferSelect;
export type InsertMensagemChat = typeof mensagensChat.$inferInsert;

/**
 * Logs de scraping para auditoria e debugging
 */
export const scrapingLogs = mysqlTable("scrapingLogs", {
  id: int("id").autoincrement().primaryKey(),
  licitacaoId: int("licitacaoId").notNull().references(() => licitacoes.id, { onDelete: "cascade" }),
  status: mysqlEnum("status", ["sucesso", "erro", "em_progresso"]).notNull(),
  mensagensCapturadasCount: int("mensagensCapturadasCount").default(0),
  mensagensNovasCount: int("mensagensNovasCount").default(0),
  erroMensagem: text("erroMensagem"),
  tempoExecucao: int("tempoExecucao"),
  iniciadoEm: timestamp("iniciadoEm").defaultNow().notNull(),
  finalizadoEm: timestamp("finalizadoEm"),
});

export type ScrapingLog = typeof scrapingLogs.$inferSelect;
export type InsertScrapingLog = typeof scrapingLogs.$inferInsert;