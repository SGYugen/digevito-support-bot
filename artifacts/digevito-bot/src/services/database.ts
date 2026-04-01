import { db } from "@workspace/db";
import {
  digevitoProblemTable,
  digevitoSolutionTable,
  digevitoCaseTable,
  digevitoKnowledgeTable,
  type DigevitoProblem,
  type DigevitoSolution,
  type DigevitoCase,
  type DigevitoKnowledge,
  type InsertCase,
  type InsertSolution,
} from "@workspace/db/schema";
import { eq, desc, gte, and, sql, inArray } from "drizzle-orm";
import { isSimilarEnough, extractKeywords, calculateSimilarity } from "./similarity.js";
import type { ProblemStats, OpenCaseGroup } from "../types/index.js";

export async function findSimilarProblem(query: string): Promise<DigevitoProblem | null> {
  const problems = await db.select().from(digevitoProblemTable).orderBy(desc(digevitoProblemTable.occurrences));

  for (const problem of problems) {
    if (isSimilarEnough(query, problem.keywords ?? [])) {
      return problem;
    }
  }
  return null;
}

export async function getOrCreateProblem(title: string, query: string): Promise<DigevitoProblem> {
  const existing = await findSimilarProblem(query);

  if (existing) {
    await db
      .update(digevitoProblemTable)
      .set({
        occurrences: sql`${digevitoProblemTable.occurrences} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(digevitoProblemTable.id, existing.id));
    return existing;
  }

  const keywords = extractKeywords(`${title} ${query}`);
  const [created] = await db
    .insert(digevitoProblemTable)
    .values({ title, keywords })
    .returning();
  return created!;
}

export async function saveSolution(data: InsertSolution): Promise<DigevitoSolution> {
  const [solution] = await db.insert(digevitoSolutionTable).values(data).returning();
  return solution!;
}

export async function getSolutionForProblem(problemId: number): Promise<DigevitoSolution | null> {
  const [solution] = await db
    .select()
    .from(digevitoSolutionTable)
    .where(eq(digevitoSolutionTable.problemId, problemId))
    .orderBy(desc(digevitoSolutionTable.createdAt))
    .limit(1);
  return solution ?? null;
}

export async function createCase(data: InsertCase): Promise<DigevitoCase> {
  const [created] = await db.insert(digevitoCaseTable).values(data).returning();
  return created!;
}

export async function updateCaseMessageId(caseId: number, newMessageId: string): Promise<void> {
  await db
    .update(digevitoCaseTable)
    .set({ messageId: newMessageId })
    .where(eq(digevitoCaseTable.id, caseId));
}

export async function solveCaseById(id: number): Promise<DigevitoCase | null> {
  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ solved: true, solvedAt: new Date() })
    .where(and(eq(digevitoCaseTable.id, id), eq(digevitoCaseTable.solved, false)))
    .returning();
  return updated ?? null;
}

export async function reopenCaseById(id: number): Promise<DigevitoCase | null> {
  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ solved: false, solvedAt: null })
    .where(and(eq(digevitoCaseTable.id, id), eq(digevitoCaseTable.solved, true)))
    .returning();
  return updated ?? null;
}

export async function trackWebEscalation(caseId: number): Promise<DigevitoCase | null> {
  const existing = await getCaseById(caseId);
  if (!existing) return null;

  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ webEscalation: true, webEscalatedAt: new Date() })
    .where(eq(digevitoCaseTable.id, caseId))
    .returning();

  if (updated && existing.problemId) {
    await db
      .update(digevitoProblemTable)
      .set({
        escalationCount: sql`${digevitoProblemTable.escalationCount} + 1`,
        updatedAt: new Date(),
      })
      .where(eq(digevitoProblemTable.id, existing.problemId));
  }

  return updated ?? null;
}

export async function solveCase(messageId: string): Promise<DigevitoCase | null> {
  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ solved: true, solvedAt: new Date() })
    .where(and(eq(digevitoCaseTable.messageId, messageId), eq(digevitoCaseTable.solved, false)))
    .returning();
  return updated ?? null;
}

export async function reopenCase(messageId: string): Promise<DigevitoCase | null> {
  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ solved: false, solvedAt: null })
    .where(and(eq(digevitoCaseTable.messageId, messageId), eq(digevitoCaseTable.solved, true)))
    .returning();
  return updated ?? null;
}

export async function incrementEscalation(problemId: number): Promise<void> {
  await db
    .update(digevitoProblemTable)
    .set({
      escalationCount: sql`${digevitoProblemTable.escalationCount} + 1`,
      updatedAt: new Date(),
    })
    .where(eq(digevitoProblemTable.id, problemId));
}

export async function deleteCase(id: number): Promise<DigevitoCase | null> {
  const existing = await getCaseById(id);
  if (!existing) return null;

  await db.delete(digevitoCaseTable).where(eq(digevitoCaseTable.id, id));

  if (existing.problemId) {
    await db
      .update(digevitoProblemTable)
      .set({
        occurrences: sql`GREATEST(${digevitoProblemTable.occurrences} - 1, 0)`,
        updatedAt: new Date(),
      })
      .where(eq(digevitoProblemTable.id, existing.problemId));
  }

  return existing;
}

export async function markFalsePositive(caseId: number): Promise<DigevitoCase | null> {
  const [updated] = await db
    .update(digevitoCaseTable)
    .set({ isFalsePositive: true, solved: false, solvedAt: null })
    .where(eq(digevitoCaseTable.id, caseId))
    .returning();
  return updated ?? null;
}

export async function getTopProblems(
  period: "week" | "month",
  limit = 10
): Promise<ProblemStats[]> {
  const cutoff = new Date();
  if (period === "week") cutoff.setDate(cutoff.getDate() - 7);
  else cutoff.setMonth(cutoff.getMonth() - 1);

  const cases = await db
    .select({
      problemId: digevitoCaseTable.problemId,
      solved: digevitoCaseTable.solved,
    })
    .from(digevitoCaseTable)
    .where(
      and(
        gte(digevitoCaseTable.createdAt, cutoff),
        eq(digevitoCaseTable.isFalsePositive, false)
      )
    );

  const statsMap = new Map<
    number,
    { occurrences: number; solvedCount: number; openCount: number }
  >();

  for (const c of cases) {
    if (!c.problemId) continue;
    const s = statsMap.get(c.problemId) ?? { occurrences: 0, solvedCount: 0, openCount: 0 };
    s.occurrences++;
    if (c.solved) s.solvedCount++;
    else s.openCount++;
    statsMap.set(c.problemId, s);
  }

  if (statsMap.size === 0) return [];

  const problemIds = [...statsMap.keys()];
  const problems = await db
    .select()
    .from(digevitoProblemTable)
    .where(inArray(digevitoProblemTable.id, problemIds));

  return problems
    .map((p) => ({
      problemId: p.id,
      title: p.title,
      occurrences: statsMap.get(p.id)?.occurrences ?? 0,
      solvedCount: statsMap.get(p.id)?.solvedCount ?? 0,
      openCount: statsMap.get(p.id)?.openCount ?? 0,
      escalationCount: p.escalationCount ?? 0,
    }))
    .sort((a, b) => b.occurrences - a.occurrences)
    .slice(0, limit);
}

export async function getGlobalStats(): Promise<{
  totalCases: number;
  solvedCases: number;
  totalProblems: number;
  solutionRate: number;
}> {
  const [totals] = await db
    .select({
      total: sql<number>`count(*)`,
      solved: sql<number>`sum(case when ${digevitoCaseTable.solved} = true then 1 else 0 end)`,
    })
    .from(digevitoCaseTable)
    .where(eq(digevitoCaseTable.isFalsePositive, false));

  const [problemCount] = await db
    .select({ count: sql<number>`count(*)` })
    .from(digevitoProblemTable);

  const total = Number(totals?.total ?? 0);
  const solved = Number(totals?.solved ?? 0);

  return {
    totalCases: total,
    solvedCases: solved,
    totalProblems: Number(problemCount?.count ?? 0),
    solutionRate: total > 0 ? Math.round((solved / total) * 100) : 0,
  };
}

export async function getOpenCases(limit = 20): Promise<DigevitoCase[]> {
  return db
    .select()
    .from(digevitoCaseTable)
    .where(and(eq(digevitoCaseTable.solved, false), eq(digevitoCaseTable.isFalsePositive, false)))
    .orderBy(desc(digevitoCaseTable.createdAt))
    .limit(limit);
}

export async function getCaseById(id: number): Promise<DigevitoCase | null> {
  const [c] = await db.select().from(digevitoCaseTable).where(eq(digevitoCaseTable.id, id));
  return c ?? null;
}

export async function getOpenCasesGrouped(): Promise<OpenCaseGroup[]> {
  const cases = await db
    .select({
      id: digevitoCaseTable.id,
      problemId: digevitoCaseTable.problemId,
      userId: digevitoCaseTable.userId,
      channelId: digevitoCaseTable.channelId,
      messageId: digevitoCaseTable.messageId,
      createdAt: digevitoCaseTable.createdAt,
    })
    .from(digevitoCaseTable)
    .where(and(eq(digevitoCaseTable.solved, false), eq(digevitoCaseTable.isFalsePositive, false)))
    .orderBy(desc(digevitoCaseTable.createdAt));

  if (cases.length === 0) return [];

  const uniqueProblemIds = [...new Set(cases.map((c) => c.problemId).filter((id): id is number => id !== null))];
  const problems = uniqueProblemIds.length > 0
    ? await db.select({ id: digevitoProblemTable.id, title: digevitoProblemTable.title, occurrences: digevitoProblemTable.occurrences })
        .from(digevitoProblemTable)
        .where(inArray(digevitoProblemTable.id, uniqueProblemIds))
    : [];

  const problemMap = new Map(problems.map((p) => [p.id, p]));

  const groupMap = new Map<string, OpenCaseGroup>();

  for (const c of cases) {
    const key = c.problemId !== null ? `p_${c.problemId}` : "unknown";
    const prob = c.problemId !== null ? problemMap.get(c.problemId) : undefined;
    const title = prob ? `${prob.title}${prob.occurrences > 1 ? ` (${prob.occurrences}x total)` : ""}` : "Problema sin clasificar";

    if (!groupMap.has(key)) {
      groupMap.set(key, { problemId: c.problemId, problemTitle: title, count: 0, cases: [] });
    }

    const group = groupMap.get(key)!;
    group.count++;
    if (group.cases.length < 3) {
      group.cases.push({ id: c.id, userId: c.userId, channelId: c.channelId, messageId: c.messageId, createdAt: c.createdAt });
    }
  }

  return [...groupMap.values()].sort((a, b) => b.count - a.count);
}

export async function searchKnowledgeBase(
  query: string,
  threshold = 0.20
): Promise<DigevitoKnowledge[]> {
  const all = await db.select().from(digevitoKnowledgeTable);

  const scored = all
    .map((entry) => ({
      entry,
      score: calculateSimilarity(`${query} ${query}`, entry.keywords),
    }))
    .filter(({ score }) => score >= threshold)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  return scored.map(({ entry }) => entry);
}

export async function getKnowledgeCount(): Promise<number> {
  const [row] = await db.select({ count: sql<number>`count(*)` }).from(digevitoKnowledgeTable);
  return Number(row?.count ?? 0);
}
