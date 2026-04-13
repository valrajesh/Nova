import {
  Component, Input, Output, EventEmitter,
  signal, inject, ViewEncapsulation
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { ChatService } from '../services/chat.service';
import {FeedbackRequest, FeedbackType } from '../models/chat.models';

@Component({
  selector: 'app-feedback-popup',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './feedback-popup.component.html',
  styleUrls: ['./feedback-popup.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class FeedbackPopupComponent {
  @Input() messageId!: string;
  @Input() feedbackType!: FeedbackType;
  @Output() close = new EventEmitter<void>();
  @Output() submitted = new EventEmitter<FeedbackType>();

  private http = inject(HttpClient);
  private chat = inject(ChatService);

  // Plain string — works directly with [(ngModel)], no type issues
  comment = '';
  isSubmitting = signal(false);
  submitError   = signal<string | null>(null);
  submitSuccess = signal(false);

  get title(): string {
    return this.feedbackType === FeedbackType.THUMBS_UP ? 'What did you like?' : 'What went wrong?';
  }

  get placeholder(): string {
    return this.feedbackType === FeedbackType.THUMBS_UP
      ? 'Tell us what was helpful...'
      : 'Tell us how we can improve...';
  }

  submit() {
    if (this.isSubmitting()) return;

    const convId = this.chat.conversationId();
    if (!convId) return;

    this.isSubmitting.set(true);
    this.submitError.set(null);

    const payload: FeedbackRequest = {
      score: this.feedbackType,
      comment: this.comment
    };

    this.chat.postFeedback(payload).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.submitSuccess.set(true);
        this.submitted.emit(this.feedbackType);
        setTimeout(() => this.close.emit(), 1200);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.submitError.set(`Failed to submit: ${err.statusText ?? 'Unknown error'}`);
      }
    });
  }

  onBackdropClick(event: MouseEvent) {
    if ((event.target as HTMLElement).classList.contains('popup-backdrop')) {
      this.close.emit();
    }
  }

  readonly FeedbackType = FeedbackType;
}
