import { pgTable, serial, text, integer, boolean, timestamp } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const digevitoKnowledgeTable = pgTable("digevito_knowledge", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  tipo: text("tipo").notNull(),
  servicio: text("servicio").notNull(),
  url: text("url").notNull(),
  description: text("description").notNull(),
  keywords: text("keywords").array().notNull().default([]),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertKnowledgeSchema = createInsertSchema(digevitoKnowledgeTable).omit({ id: true, createdAt: true });
export type DigevitoKnowledge = typeof digevitoKnowledgeTable.$inferSelect;
export type InsertKnowledge = z.infer<typeof insertKnowledgeSchema>;

export const digevitoProblemTable = pgTable("digevito_problems", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  keywords: text("keywords").array().notNull().default([]),
  occurrences: integer("occurrences").notNull().default(1),
  escalationCount: integer("escalation_count").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export const digevitoSolutionTable = pgTable("digevito_solutions", {
  id: serial("id").primaryKey(),
  problemId: integer("problem_id").notNull().references(() => digevitoProblemTable.id),
  description: text("description").notNull(),
  causeDescription: text("cause_description").notNull().default(""),
  steps: text("steps").array().notNull().default([]),
  source: text("source").notNull().default("ai"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const digevitoCaseTable = pgTable("digevito_cases", {
  id: serial("id").primaryKey(),
  problemId: integer("problem_id").references(() => digevitoProblemTable.id),
  messageId: text("message_id").notNull(),
  channelId: text("channel_id").notNull(),
  threadId: text("thread_id"),
  userId: text("user_id").notNull(),
  guildId: text("guild_id").notNull(),
  originalQuery: text("original_query").notNull(),
  solved: boolean("solved").notNull().default(false),
  solvedAt: timestamp("solved_at"),
  isFalsePositive: boolean("is_false_positive").notNull().default(false),
  webEscalation: boolean("web_escalation").notNull().default(false),
  webEscalatedAt: timestamp("web_escalated_at"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const insertProblemSchema = createInsertSchema(digevitoProblemTable).omit({ id: true, createdAt: true, updatedAt: true });
export const insertSolutionSchema = createInsertSchema(digevitoSolutionTable).omit({ id: true, createdAt: true });
export const insertCaseSchema = createInsertSchema(digevitoCaseTable).omit({ id: true, createdAt: true });

export type DigevitoProblem = typeof digevitoProblemTable.$inferSelect;
export type DigevitoSolution = typeof digevitoSolutionTable.$inferSelect;
export type DigevitoCase = typeof digevitoCaseTable.$inferSelect;
export type InsertProblem = z.infer<typeof insertProblemSchema>;
export type InsertSolution = z.infer<typeof insertSolutionSchema>;
export type InsertCase = z.infer<typeof insertCaseSchema>;
