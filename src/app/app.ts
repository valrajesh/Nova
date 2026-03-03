import {Component, HostListener} from '@angular/core';
import {ChatPanelComponent} from './chat-panel.component/chat-panel.component';
import {SqlPanelComponent} from './sql-panel.component/sql-panel.component';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [ChatPanelComponent, SqlPanelComponent],
  templateUrl: './app.html',
  styleUrl: './app.css'
})
export class App {

  leftWidth = 40; // %
  dragging = false;

  startDrag() {
    this.dragging = true;
  }

  stopDrag() {
    this.dragging = false;
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(event: MouseEvent) {
    if (!this.dragging) return;

    const percent = (event.clientX / window.innerWidth) * 100;
    this.leftWidth = Math.min(60, Math.max(20, percent));
  }


/*  startResize(event: MouseEvent) {
    const startX = event.clientX;

    const move = (e: MouseEvent) => {
      const delta = e.clientX - startX;
      const percent = (delta / window.innerWidth) * 100;
      this.leftWidth = Math.min(70, Math.max(20, this.leftWidth + percent));
    };

    const stop = () => {
      window.removeEventListener('mousemove', move);
      window.removeEventListener('mouseup', stop);
    };

    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', stop);
  }*/
}
