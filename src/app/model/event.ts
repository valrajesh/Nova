export interface SseEvent{
  eventType: string;
  data: any;
}


export interface MessageRequest{
   content: string;
}


export interface FeedbackRequest{
  score: string;
  comment: string;
  ai_response?: string;
}


export interface ConversationSession{
  conversation_id: string;
  created_at: string;
}


export interface Message {
  type: 'user' | 'bot';
  content: string;
}
