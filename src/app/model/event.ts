export interface SseEvent{
  eventType: string;
  data: any;
}


export interface MessageRequest{
   content: string;
}


export interface Message {
  type: 'user' | 'bot';
  content: string;
}
