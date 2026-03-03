import {ChangeDetectorRef, Component, OnDestroy, OnInit} from '@angular/core';
import {ChatService} from '../shared/chat.service';
import {CommonModule} from '@angular/common';
import {Subscription} from 'rxjs';

@Component({
  selector: 'app-sql-panel',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './sql-panel.component.html',
  styleUrl: './sql-panel.component.css'
})
export class SqlPanelComponent implements OnInit, OnDestroy{

  sqlQueries: string[] = [];
  private readonly subscription!: Subscription;
  constructor(private readonly chatService: ChatService, private readonly cdr: ChangeDetectorRef) {
  }

  ngOnInit(): void {
    this.chatService.sql$.subscribe(query => {
        this.sqlQueries.push(query);
        this.cdr.detectChanges();
    })
  }

  ngOnDestroy(): void {
    this.subscription.unsubscribe();
  }



}
