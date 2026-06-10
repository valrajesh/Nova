import { Injectable, signal, inject, NgZone } from '@angular/core';
import {ChatMessage, ConversationSession, FeedbackRequest, MessageRequest, SqlQuery, SqlResult} from '../models/chat.models';
import {environment} from '../../environments/environment';
import {HttpClient} from '@angular/common/http';
import { Observable } from 'rxjs';
import { MsalService } from '@azure/msal-angular';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly zone = inject(NgZone);
  private readonly http = inject(HttpClient);
  private readonly msalService = inject(MsalService);

  conversationId = signal<string | null>(null);
  isInitializing = signal(true);   // true while fetching conversation_id
  initError = signal<string | null>(null);

  messages = signal<ChatMessage[]>([
    {
      id: '1',
      role: 'bot',
      content: 'Hello! I\'m **C.A.R.A** — your Conversational Analytics & Reporting Assistant. Ask me anything about your data and I\'ll generate insights along with the SQL queries used.',
      timestamp: new Date(),
      isStreaming: false
    }
  ]);

  queries = signal<SqlQuery[]>([]);
  isStreaming = signal(false);

  private queryCounter = 1;

  addUserMessage(content: string): ChatMessage {
    const msg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content,
      timestamp: new Date(),
      isStreaming: false
    };
    this.messages.update(msgs => [...msgs, msg]);
    return msg;
  }

  addBotPlaceholder(): ChatMessage {
    const msg: ChatMessage = {
      id: Date.now().toString(),
      role: 'bot',
      content: '',
      timestamp: new Date(),
      isStreaming: true
    };
    this.messages.update(msgs => [...msgs, msg]);
    return msg;
  }

  appendChunk(id: string, chunk: string) {
    this.messages.update(msgs =>
      msgs.map(m => m.id === id && m.role === 'bot'? { ...m, content: m.content + chunk } : m)
    );
  }

  finishStreaming(id: string) {
    this.messages.update(msgs =>
      msgs.map(m => m.id === id ? { ...m, isStreaming: false } : m)
    );
    this.isStreaming.set(false);
  }

  addQuery(sql: string, result?: SqlResult): SqlQuery {
    const query: SqlQuery = {
      id: Date.now().toString(),
      title: `Query #${this.queryCounter++}`,
      sql,
      result,
      timestamp: new Date()
    };
    this.queries.update(qs => [...qs, query]);
    return query;
  }

  createConversation() {
    this.isInitializing.set(true);
    this.initError.set(null);
    //remove the below two lines when backend is ready
    //this.conversationId.set('550e8400-e29b-41d4-a716-446655440000');
    //this.isInitializing.set(false);
    console.log("inside convo");

    //enable this when the backend is ready
    this.http.post<ConversationSession>(`${environment.apiUrl}/v1/conversations`, {}).subscribe({
      next: (data) => {
        this.conversationId.set(data.conversation_id);
        this.isInitializing.set(false);
      },
      error: (err) => {
        this.initError.set(`Server error ${err.status}: ${err.statusText}`);
        this.isInitializing.set(false);
      }
    });

  }
  postFeedback(feedback : FeedbackRequest): Observable<any>{
    return this.http.post(`${environment.apiUrl}/conversations/{conversationId}/feedback`, feedback);
  }

  sendMessage(prompt : MessageRequest) {
    const url = `${environment.apiUrl}/v1/conversations/${this.conversationId()}/stream`;
    this.addUserMessage(prompt.content);
    const botMsg = this.addBotPlaceholder();
    this.isStreaming.set(true);

    const tokenResponse = this.msalService.acquireTokenSilent({
      scopes: ['api://00c98dc5-a3c6-46fb-ab6d-e10c47f03f95/default']
    });

    tokenResponse.subscribe(token => {
      fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'text/event-stream',
          'Authorization': `Bearer ${token.accessToken}`,
        },
        body: JSON.stringify(prompt)
      })
        .then(response => {
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          if (!response.body) throw new Error('No response body');

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          const read = () => {
            reader.read().then(({ done, value }) => {
              if (done) {
                this.zone.run(() => this.finishStreaming(botMsg.id));
                return;
              }

              buffer += decoder.decode(value, { stream: true });

              const blocks = buffer.split('\n\n');
              // Last element may be incomplete — keep it in buffer
              buffer = blocks.pop() ?? '';

              for (const block of blocks) {
                if (!block.trim()) continue;
                this.zone.run(() => this.parseBlock(block, botMsg.id));
              }

              read();
            }).catch(err => {
              this.zone.run(() => {
                this.appendChunk(botMsg.id, `\n\n⚠️ Stream error: ${err.message}`);
                this.finishStreaming(botMsg.id);
              });
            });
          };

          read();
        })
        .catch(err => {
          this.zone.run(() => {
            this.appendChunk(botMsg.id, `\n\n⚠️ Connection error: ${err.message}`);
            this.finishStreaming(botMsg.id);
          });
        });
    })
  }

  private parseBlock(block: string, botMsgId: string) {
    const lines = block.split('\n');

    let eventType = 'message';
    let dataStr = '';

    for (const line of lines) {
      if (line.startsWith('event:')) {
        eventType = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataStr = line.slice(5).trim();
      }
    }

    if (!dataStr) return;

    let data: any;
    try {
      data = JSON.parse(dataStr);
    } catch {
      if (eventType === 'message') this.appendChunk(botMsgId, dataStr);
      return;
    }

    switch (eventType) {
      case 'message':
        if (data.content !== undefined) {
          this.appendChunk(botMsgId, data.content);
        }
        break;

      case 'sql':
        if (data.query !== undefined) {
          this.addQuery(data.query);
        }
        break;

      case 'result':
        if (data) {
          this.queries.update(qs => {
            if (qs.length === 0) return qs;
            const last = { ...qs[qs.length - 1], result: data as SqlResult };
            return [...qs.slice(0, -1), last];
          });
        }
        break;

      case 'done':
        this.finishStreaming(botMsgId);
        break;

      case 'error':
        this.appendChunk(botMsgId, `\n\n⚠️ ${data.message ?? data}`);
        this.finishStreaming(botMsgId);
        break;
    }
  }
}
