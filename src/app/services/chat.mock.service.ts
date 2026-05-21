import { Injectable, signal, inject, NgZone } from '@angular/core';
import {ChatMessage, ConversationSession, FeedbackRequest, MessageRequest, SqlQuery, SqlResult} from '../models/chat.models';
import {environment} from '../../environments/environment';
import {HttpClient} from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ChatService {
  private readonly zone = inject(NgZone);
  private readonly http = inject(HttpClient);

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
    this.conversationId.set('550e8400-e29b-41d4-a716-446655440000');
    this.isInitializing.set(false);

    //enable this when the backend is ready
    /*this.http.post<ConversationSession>(`${environment.apiUrl}/conversations`, {}).subscribe({
      next: (data) => {
        this.conversationId.set(data.conversation_id);
        this.isInitializing.set(false);
      },
      error: (err) => {
        this.initError.set(`Server error ${err.status}: ${err.statusText}`);
        this.isInitializing.set(false);
      }
    });*/

  }

  postFeedback(feedback : FeedbackRequest): Observable<any>{
     return this.http.post(`${environment.apiUrl}/conversations/{conversationId}/feedback`, feedback);
  }

  sendMessage(prompt: MessageRequest) {
    this.addUserMessage(prompt.content);
    const botMsg = this.addBotPlaceholder();
    this.isStreaming.set(true);
    this.streamMockResponse(botMsg.id);
  }

  private streamMockResponse(botMsgId: string) {
    const mockSql = `SELECT\n  category,\n  SUM(revenue) AS total_revenue,\n  COUNT(*) AS order_count\nFROM orders\nWHERE order_date >= DATEADD(month, -3, GETDATE())\nGROUP BY category\nORDER BY total_revenue DESC;`;

    const mockResult: SqlResult = {
      columns: ['category', 'total_revenue', 'order_count'],
      rows: [
        ['Electronics', 148200.5, 312],
        ['Clothing', 94750.0, 581],
        ['Home & Garden', 67320.75, 428],
        ['Sports', 43100.25, 267],
        ['Books', 18450.0, 934]
      ],
      rowCount: 5,
      executionTime: 142
    };

    const messageChunks = [
      "Sure! Here's an analysis of your **top revenue categories** over the last 3 months.\n\n",
      "I ran a query against the `orders` table, grouping sales by category. ",
      "Here are the highlights:\n\n",
      "- 🥇 **Electronics** leads with **$148,200** in revenue across 312 orders.\n",
      "- 👗 **Clothing** follows at **$94,750** with the second-highest order volume.\n",
      "- 🏡 **Home & Garden** brought in **$67,320** — a solid performer.\n\n",
      "📌 *Note: Books had the most orders (934) but the lowest revenue, suggesting lower average order values.*\n\n",
      "Let me know if you'd like to drill down further or compare with a previous period!"
    ];

    const events: Array<{ delayMs: number; block: string }> = [];

    // Stream message chunks one by one
    let cumulativeDelay = 100;
    for (const chunk of messageChunks) {
      events.push({
        delayMs: cumulativeDelay,
        block: `event: message\ndata: ${JSON.stringify({ content: chunk })}`
      });
      cumulativeDelay += 120 + Math.random() * 100;
    }

    // Emit the SQL query event
    events.push({
      delayMs: cumulativeDelay,
      block: `event: sql\ndata: ${JSON.stringify({ query: mockSql })}`
    });
    cumulativeDelay += 300;

    // Emit the result event
    events.push({
      delayMs: cumulativeDelay,
      block: `event: result\ndata: ${JSON.stringify(mockResult)}`
    });
    cumulativeDelay += 200;

    // Emit done event
    events.push({
      delayMs: cumulativeDelay,
      block: `event: done\ndata: {}`
    });

    // Schedule each event
    for (const ev of events) {
      setTimeout(() => {
        this.zone.run(() => this.parseBlock(ev.block, botMsgId));
      }, ev.delayMs);
    }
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
