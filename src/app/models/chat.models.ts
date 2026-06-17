export interface ChatMessage {
  id: string;
  role: 'user' | 'bot';
  content: string;
  timestamp: Date;
  isStreaming?: boolean; // Indicates if the message is still being streamed
}

export interface SqlQuery {
  id: string;
  title: string;
  sql: string;
  result?: SqlResult;
  timestamp: Date;
}

export interface SqlResult {
  columns: string[];
  rows: any[][];
  rowCount: number;
  executionTime?: number;
}

export interface MessageRequest{
  content: string;
}


export interface FeedbackRequest{
  score: FeedbackType;
  comment: string;
  ai_response?: string;
}


export interface ConversationSession{
  conversation_id: string;
  created_at: string;
}

export interface ExportFile {
  name: string;
  size: string;
  createdAt: Date;
}

export enum FeedbackType{
   THUMBS_UP = 'thumbs_up',
   THUMBS_DOWN = 'thumbs_down'
}

export enum MessageContents{
  DEFAULT = 'default',
  BOT = 'bot',
  USER = 'user',
  DEFAULT_CONTENT = 'Hello! I\'m **C.A.R.A** — Colruyt Analytics for Retail & Affinity. Ask me anything about your data and I\'ll generate insights along with the SQL queries used.',
}
