import {Component, DestroyRef, effect, ElementRef, inject, OnInit, signal, ViewChild, ViewEncapsulation} from '@angular/core';
import {CommonModule} from '@angular/common';
import {SqlPanelComponent} from './components/sql-panel/sql-panel.component';
import {ChatPanelComponent} from './components/chat-panel/chat-panel.component';
import {DividerComponent} from './components/divider/divider.component';
import {ChatService} from './services/chat.service';
import {MsalAuthService} from '@colruytgroup/msal-angular';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, SqlPanelComponent, ChatPanelComponent, DividerComponent],
  encapsulation: ViewEncapsulation.None,
  templateUrl: `./app.html`,
  styleUrls: ['./app.css'],
})
export class App {
  @ViewChild('container') containerRef!: ElementRef<HTMLDivElement>;
  private readonly authService = inject(MsalAuthService);
  private readonly destroyRef = inject(DestroyRef);

  chat = inject(ChatService);
  leftWidth = signal(420);
  isPanelCollapsed = signal(false);
  private lastWidth = 420;

  constructor() {
    effect(() => {

      const activeUser = this.authService.activeAccount();
      if(activeUser){
        console.log('active user : '+activeUser);
       this.init();
      }
    });

  }

  init() {
    console.log('inside init');
    this.chat.createConversation();
  }

  onDrag(clientX: number) {
    const container = this.containerRef?.nativeElement;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const clamped = Math.max(240, Math.min(clientX - rect.left, rect.width * 0.7));
    this.leftWidth.set(clamped);
    this.lastWidth = clamped;
  }

  onPanelCollapsed(collapsed: boolean) {
    this.isPanelCollapsed.set(collapsed);
    if (!collapsed) this.leftWidth.set(this.lastWidth);
  }
}
