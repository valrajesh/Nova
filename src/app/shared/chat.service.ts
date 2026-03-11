import {Injectable, NgZone} from '@angular/core';
import {filter, map, Observable, Subject, tap} from 'rxjs';
import {environment} from '../../environments/environment';
import {ConversationSession, FeedbackRequest, MessageRequest, SseEvent} from '../model/event';
import { HttpClient } from '@angular/common/http';

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private readonly eventSubject = new Subject<SseEvent>();
  private conversationId: string | null = null;
  constructor(private readonly ngZone: NgZone, private http: HttpClient) {
  }


  createConversation(){
     this.http.post<ConversationSession>(`${environment.apiUrl}/rest/conversations`, {})
      .subscribe({
        next: (conversationSession) => this.conversationId = conversationSession.conversation_id,
        error: (err) => console.error('cannot create conversation', err)
        });
  }

  postFeedback(feedback: FeedbackRequest){
    this.http.post(`${environment.apiUrl}/rest/conversations/{conversation_id}/feedback`, feedback);
  }

  // each component subscribes to its own stream
  message$ = this.eventSubject.asObservable().pipe(
    tap(ev => console.log('Received event:', ev.eventType+':'+JSON.stringify(ev.data))),
    filter(e => e.eventType === 'message'),
    map(e => e.data.content)
  );

  sql$ = this.eventSubject.asObservable().pipe(
    filter(e => e.eventType === 'sql'),
    map(e => e.data.query)
  );

  done$ = this.eventSubject.asObservable().pipe(
    filter(e => e.eventType === 'done'),
    map(e => e.data)
  );

  stream(prompt: MessageRequest): Observable<void> {
    const url = `${environment.apiUrl}/rest/conversations/dsdsd-1234dd-ddd/stream`;
    return new Observable(observer => {
      const controller = new AbortController();
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'text/event-stream' },
        body: JSON.stringify( prompt ),
        signal: controller.signal
      })
        .then(response => {
          const reader = response.body!.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          const read = () => {
            reader.read().then(({ done, value }) => {
              if (done) {
                this.ngZone.run(() => {
                  //this.eventSubject.complete();
                  observer.complete();
                });
                return;
              }

              buffer += decoder.decode(value, { stream: true });
              const blocks = buffer.split('\n\n');
              buffer = blocks.pop()!;

              blocks.forEach(block => {
                const lines = block.split('\n');
                let eventType = 'message';
                let dataStr = '';

                lines.forEach(line => {
                  if (line.startsWith('event:')) eventType = line.replace('event:', '').trim();
                  else if (line.startsWith('data:')) dataStr = line.replace('data:', '').trim();
                });

                if (dataStr) {
                  try {
                    console.log('main method event:', eventType+':'+JSON.parse(dataStr))
                    this.ngZone.run(() =>{
                      this.eventSubject.next({ eventType: eventType, data: JSON.parse(dataStr) });
                    })
                  } catch {
                    this.ngZone.run(() =>{
                      this.eventSubject.next({ eventType: eventType, data: dataStr });
                    })
                  }
                }
              });

              read();
            });
          };

          read();
        })
        .catch(err => {
          if (err.name !== 'AbortError') this.ngZone.run(() => observer.error(err));
        });

      return () => controller.abort();
    });
  }
}
