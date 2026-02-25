import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, licitacoes, mensagensChat, scrapingLogs, InsertLicitacao, InsertMensagemChat, InsertScrapingLog } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// TODO: add feature queries here as your schema grows.

/**
 * Licitações
 */
export async function getLicitacoes() {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(licitacoes).orderBy((t) => t.ultimaAtualizacao);
}

export async function getLicitacaoByNumero(numero: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(licitacoes).where(eq(licitacoes.numeroLicitacao, numero)).limit(1);
  return result[0];
}

export async function createLicitacao(numero: string) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(licitacoes).values({
    numeroLicitacao: numero,
    status: "ativa",
  });
  return result;
}

export async function updateLicitacao(id: number, data: Partial<InsertLicitacao>) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.update(licitacoes).set(data).where(eq(licitacoes.id, id));
}

export async function deleteLicitacao(id: number) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.delete(licitacoes).where(eq(licitacoes.id, id));
}

/**
 * Mensagens de Chat
 */
export async function getMensagensLicitacao(licitacaoId: number, limit = 100, offset = 0) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(mensagensChat).where(eq(mensagensChat.licitacaoId, licitacaoId)).orderBy((t) => t.dataHora).limit(limit).offset(offset);
}

export async function createMensagensChat(dados: InsertMensagemChat[]) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (dados.length === 0) return { insertedId: null };
  return db.insert(mensagensChat).values(dados).onDuplicateKeyUpdate({
    set: { criadoEm: new Date() },
  });
}

/**
 * Logs de Scraping
 */
export async function createScrapingLog(data: InsertScrapingLog) {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  return db.insert(scrapingLogs).values(data);
}

export async function getUltimoScrapingLog(licitacaoId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(scrapingLogs).where(eq(scrapingLogs.licitacaoId, licitacaoId)).orderBy((t) => t.iniciadoEm).limit(1);
  return result[0];
}
