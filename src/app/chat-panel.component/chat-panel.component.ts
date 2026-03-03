import {ChangeDetectorRef, Component, OnDestroy, OnInit} from '@angular/core';
import { FormsModule } from '@angular/forms';
import {CommonModule} from '@angular/common';
import {MessageRequest, Message} from '../model/event';
import {ChatService} from '../shared/chat.service';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-chat-panel',
  standalone: true,
  imports: [FormsModule, CommonModule],
  templateUrl: './chat-panel.component.html',
  styleUrl: './chat-panel.component.css'
})
export class ChatPanelComponent implements OnInit, OnDestroy{
  constructor(private readonly chatService: ChatService, private readonly cdr: ChangeDetectorRef) {
  }

  input = '';
  messages: Message[] = [
    { type: 'bot', content: 'Hello! Ask me anything.' }
  ];
  private subscription!: Subscription;
  private doneSub!: Subscription;

  ngOnInit(): void {
    this.subscription = this.chatService.message$.subscribe(chunkData => {
        const last = this.messages[this.messages.length - 1];
        // Append chunk
        last.content += chunkData;
        this.cdr.detectChanges();
        //this.messages.push({type: 'bot', content: chunkData});
    });

    this.doneSub = this.chatService.done$.subscribe(() => {
      //this.isStreaming = false;
      this.cdr.detectChanges();
    });
  }

  send() {
    if (!this.input.trim()) return;
    const messageRequest : MessageRequest = {
      content: this.input
    }
    this.chatService.stream(messageRequest).subscribe();
    this.cdr.detectChanges();
    this.messages.push({ type: 'user', content: this.input });
    this.messages.push({ type: 'bot', content: '' });

    this.input = '';
  }


  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }


}
