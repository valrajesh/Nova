import {
  Component, inject, signal, ViewChild, ElementRef,
  AfterViewChecked, ViewEncapsulation, effect
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ChatService } from '../../services/chat.service';
import { FeedbackPopupComponent } from '../../feedback-popup/feedback-popup.component';
import {FeedbackType, MessageRequest } from '../../models/chat.models';

interface FeedbackState {
  messageId: string;
  type: FeedbackType;
}

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, FeedbackPopupComponent],
  templateUrl: './chat-panel.component.html',
  styleUrls: ['./chat-panel.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class ChatPanelComponent implements AfterViewChecked {
  @ViewChild('messagesEnd') messagesEnd!: ElementRef;

  chat = inject(ChatService);
  inputText = signal('');
  private shouldScroll = false;

  // Expose signals directly so Angular tracks them in template
  messages    = this.chat.messages;
  isStreaming = this.chat.isStreaming;

  // Feedback popup state
  activeFeedback = signal<FeedbackState | null>(null);

  // Track which messages already have feedback submitted
  // key: messageId, value: 'up' | 'down'
  feedbackGiven = signal<Record<string, FeedbackType>>({});

  constructor() {
    effect(() => {
      this.messages();
      this.shouldScroll = true;
    });
  }

  ngAfterViewChecked() {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  scrollToBottom() {
    try {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth' });
    } catch {}
  }

  sendMessage() {
    const text = this.inputText().trim();
    if (!text || this.isStreaming()) return;
    this.inputText.set('');
    const content: MessageRequest = {content: text}
    this.chat.sendMessage(content);
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  // ── Feedback ──────────────────────────────────────────────────────────────
  openFeedback(messageId: string, type: FeedbackType) {
    this.activeFeedback.set({ messageId, type });
  }

  onFeedbackSubmitted(type: FeedbackType) {
    const msgId = this.activeFeedback()?.messageId;
    if (msgId) {
      this.feedbackGiven.update(map => ({ ...map, [msgId]: type }));
    }
  }

  onFeedbackSubmittedEvent(event: unknown) {
    this.onFeedbackSubmitted(event as FeedbackType);
  }

  onFeedbackClosed() {
    this.activeFeedback.set(null);
  }

  getFeedback(messageId: string): FeedbackType | null {
    return this.feedbackGiven()[messageId] ?? null;
  }

  // ── Markdown renderer ─────────────────────────────────────────────────────
  renderContent(content: string): string {
    if (!content) return '';

    let html = content
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    html = html.replace(/```[\w]*\n?([\s\S]*?)```/g, '<pre class="inline-code-block"><code>$1</code></pre>');
    html = html.replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>');
    html = html.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
    html = html.replace(/\*([^*]+)\*/g, '<em>$1</em>');

    const lines = html.split('\n');
    const result: string[] = [];
    let inList = false;
    let listType = '';

    for (const line of lines) {
      if (/^\s*[-•]\s.+/.test(line)) {
        if (!inList || listType !== 'ul') {
          if (inList) result.push(`</${listType}>`);
          result.push('<ul class="msg-list">');
          inList = true; listType = 'ul';
        }
        result.push(`<li>${line.replace(/^\s*[-•]\s/, '')}</li>`);
        continue;
      }
      if (/^\d+\.\s.+/.test(line)) {
        if (!inList || listType !== 'ol') {
          if (inList) result.push(`</${listType}>`);
          result.push('<ol class="msg-list">');
          inList = true; listType = 'ol';
        }
        result.push(`<li>${line.replace(/^\d+\.\s/, '')}</li>`);
        continue;
      }
      if (inList) { result.push(`</${listType}>`); inList = false; listType = ''; }
      result.push(line.trim() === '' ? '<br>' : line);
    }

    if (inList) result.push(`</${listType}>`);
    return result.join('\n');
  }

  formatTime(date: Date): string {
    return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  protected readonly FeedbackType = FeedbackType;
}
