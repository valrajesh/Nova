import {
  Component, EventEmitter, HostListener, Output, signal
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-divider',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="divider"
      [class.dragging]="isDragging()"
      (mousedown)="startDrag($event)"
      (touchstart)="startTouchDrag($event)"
    >
      <div class="divider-track">
        <div class="divider-handle">
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
          <span></span>
        </div>
      </div>
    </div>
  `,
  styles: [`
    :host {
      display: flex;
      flex-shrink: 0;
      align-self: stretch;
    }

    .divider {
      width: 6px;
      height: 100%;
      cursor: col-resize;
      background: #d4d4dc;
      position: relative;
      z-index: 10;
      transition: background 0.2s;
      display: flex;
      align-items: center;
      justify-content: center;
      user-select: none;
    }

    .divider:hover,
    .divider.dragging {
      background: #9090b0;
    }

    .divider-track {
      position: absolute;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      display: flex;
      align-items: center;
      justify-content: center;
      pointer-events: none;
    }

    .divider-handle {
      display: flex;
      flex-direction: column;
      gap: 4px;
      align-items: center;
      opacity: 0;
      transition: opacity 0.2s;
    }

    .divider:hover .divider-handle,
    .divider.dragging .divider-handle {
      opacity: 1;
    }

    .divider-handle span {
      display: block;
      width: 3px;
      height: 3px;
      border-radius: 50%;
      background: #555;
    }
  `]
})
export class DividerComponent {
  @Output() drag = new EventEmitter<number>();
  isDragging = signal(false);

  startDrag(e: MouseEvent) {
    this.isDragging.set(true);
    e.preventDefault();
  }

  startTouchDrag(e: TouchEvent) {
    this.isDragging.set(true);
  }

  @HostListener('document:mousemove', ['$event'])
  onMouseMove(e: MouseEvent) {
    if (!this.isDragging()) return;
    this.drag.emit(e.clientX);
  }

  @HostListener('document:mouseup')
  onMouseUp() {
    this.isDragging.set(false);
  }

  @HostListener('document:touchmove', ['$event'])
  onTouchMove(e: TouchEvent) {
    if (!this.isDragging()) return;
    this.drag.emit(e.touches[0].clientX);
  }

  @HostListener('document:touchend')
  onTouchEnd() {
    this.isDragging.set(false);
  }
}
