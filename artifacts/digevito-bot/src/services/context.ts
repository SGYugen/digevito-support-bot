import type { UserContext, ConversationMessage } from "../types/index.js";
import { CONTEXT_TTL_MS, MAX_CONTEXT_MESSAGES } from "../utils/constants.js";

const contextStore = new Map<string, UserContext>();

function getContextKey(userId: string, channelId: string): string {
  return `${userId}:${channelId}`;
}

export function getContext(userId: string, channelId: string): UserContext {
  const key = getContextKey(userId, channelId);
  const existing = contextStore.get(key);
  const now = Date.now();

  if (existing && now - existing.lastActivity < CONTEXT_TTL_MS) {
    return existing;
  }

  const fresh: UserContext = {
    messages: [],
    currentProblem: null,
    lastBotMessageId: null,
    activeCaseId: null,
    lastActivity: now,
  };
  contextStore.set(key, fresh);
  return fresh;
}

export function addToContext(
  userId: string,
  channelId: string,
  role: "user" | "assistant",
  content: string
): void {
  const ctx = getContext(userId, channelId);
  const msg: ConversationMessage = { role, content, timestamp: Date.now() };
  ctx.messages.push(msg);
  if (ctx.messages.length > MAX_CONTEXT_MESSAGES) {
    ctx.messages = ctx.messages.slice(-MAX_CONTEXT_MESSAGES);
  }
  ctx.lastActivity = Date.now();
}

export function setCurrentProblem(userId: string, channelId: string, problem: string): void {
  const ctx = getContext(userId, channelId);
  ctx.currentProblem = problem;
  ctx.lastActivity = Date.now();
}

export function setLastBotMessage(userId: string, channelId: string, messageId: string): void {
  const ctx = getContext(userId, channelId);
  ctx.lastBotMessageId = messageId;
  ctx.lastActivity = Date.now();
}

export function setActiveCase(userId: string, channelId: string, caseId: number): void {
  const ctx = getContext(userId, channelId);
  ctx.activeCaseId = caseId;
  ctx.lastActivity = Date.now();
}

export function clearActiveCase(userId: string, channelId: string): void {
  const ctx = getContext(userId, channelId);
  ctx.activeCaseId = null;
  ctx.lastBotMessageId = null;
  ctx.lastActivity = Date.now();
}

export function clearContext(userId: string, channelId: string): void {
  contextStore.delete(getContextKey(userId, channelId));
}

setInterval(() => {
  const now = Date.now();
  for (const [key, ctx] of contextStore.entries()) {
    if (now - ctx.lastActivity > CONTEXT_TTL_MS) {
      contextStore.delete(key);
    }
  }
}, CONTEXT_TTL_MS);
