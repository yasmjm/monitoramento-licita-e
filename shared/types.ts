/**
 * Unified type exports
 * Import shared types from this single entry point.
 */

export type * from "../drizzle/schema";
export * from "./_core/errors";

// Re-export tipos do schema para facilitar uso no frontend
export type { Licitacao, MensagemChat, ScrapingLog } from "../drizzle/schema";
