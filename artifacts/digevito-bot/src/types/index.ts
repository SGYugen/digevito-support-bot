export type MessageType = "support" | "payment" | "offtopic" | "toxic" | "solved";

export interface ClassificationResult {
  type: MessageType;
  confidence: number;
}

export interface SupportAnalysis {
  title: string;
  errorCode: string | null;
  description: string;
  keywords: string[];
  isPaymentRelated: boolean;
  isToxic: boolean;
  isOffTopic: boolean;
}

export interface SolutionResult {
  title: string;
  description: string;
  steps: string[];
  source: "db" | "web" | "ai" | "kb";
  causeDescription: string;
  sourceUrl?: string;
  officialArticles?: Array<{ title: string; url: string }>;
}

export interface SearchResult {
  title: string;
  snippet: string;
  url: string;
}

export interface ConversationMessage {
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export interface UserContext {
  messages: ConversationMessage[];
  currentProblem: string | null;
  lastBotMessageId: string | null;
  activeCaseId: number | null;
  lastActivity: number;
}

export interface ProblemStats {
  problemId: number;
  title: string;
  occurrences: number;
  solvedCount: number;
  openCount: number;
  escalationCount: number;
}

export interface WeeklyReport {
  period: string;
  totalCases: number;
  solvedCases: number;
  solutionRate: number;
  topProblems: ProblemStats[];
  newProblems: number;
}

export interface OpenCaseGroup {
  problemId: number | null;
  problemTitle: string;
  count: number;
  cases: Array<{
    id: number;
    userId: string;
    channelId: string;
    messageId: string;
    createdAt: Date;
  }>;
}
