import { Component, inject, signal, Output, EventEmitter, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ChatService } from '../../services/chat.service';

@Component({
  selector: 'app-sql-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sql-panel.component.html',
  styleUrls: ['./sql-panel.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class SqlPanelComponent {
  chat = inject(ChatService);

  @Output() panelCollapsed = new EventEmitter<boolean>();

  isPanelCollapsed = signal(false);
  queryStates = signal<Map<string, boolean>>(new Map());

  // Expose signals directly — NOT via getter — so template tracks them
  queries = this.chat.queries;

  togglePanel() {
    this.isPanelCollapsed.update(v => !v);
    this.panelCollapsed.emit(this.isPanelCollapsed());
  }

  toggleQuery(id: string, event: MouseEvent) {
    event.stopPropagation();
    const next = new Map(this.queryStates());
    next.set(id, !next.get(id));
    this.queryStates.set(next);
  }

  highlightSql(sql: string): string {
    const keywords = ['SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'GROUP BY', 'ORDER BY',
      'JOIN', 'LEFT JOIN', 'RIGHT JOIN', 'INNER JOIN', 'ON', 'AS', 'WITH',
      'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'INSERT', 'UPDATE', 'DELETE',
      'CREATE', 'DROP', 'ALTER', 'TABLE', 'INDEX', 'NOT', 'IN', 'LIKE',
      'IS', 'NULL', 'DISTINCT', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN',
      'ROUND', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END', 'BY', 'DESC', 'ASC',
      'DATE_TRUNC', 'INTERVAL', 'CURRENT_DATE', 'BETWEEN'];

    let result = sql
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

    result = result.replace(/(--[^\n]*)/g, '<span class="sql-comment">$1</span>');
    result = result.replace(/'([^']*)'/g, `<span class="sql-string">'$1'</span>`);
    keywords.forEach(kw => {
      const regex = new RegExp(`\\b(${kw})\\b`, 'g');
      result = result.replace(regex, `<span class="sql-keyword">$1</span>`);
    });
    result = result.replace(/\b([A-Z_]{2,})(?=\s*\()/g, '<span class="sql-function">$1</span>');
    return result;
  }

  copyQuery(sql: string, event: MouseEvent) {
    event.stopPropagation();
    navigator.clipboard.writeText(sql);
  }

  formatTime(ms?: number): string {
    return ms ? `${ms}ms` : '';
  }
}
