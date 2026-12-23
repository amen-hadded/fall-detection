import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { ApiService } from './api.service';

@Component({
  selector: 'app-root',
  imports: [DatePipe, RouterLink, RouterLinkActive, RouterOutlet],
  template: `
    <header>
      <a class="brand" routerLink="/">Surveillance des chutes</a>
      <nav>
        <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Accueil</a>
        <a routerLink="/chutes" routerLinkActive="active">Chutes</a>
        <a routerLink="/personnes" routerLinkActive="active">Personnes</a>
      </nav>
    </header>
    <div role="alert">
      @if (api.alert(); as fall) {
        <div class="alert">
          <p><strong>{{ api.nameOf(fall.person_id) }}</strong> : chute détectée à {{ fall.date | date: 'HH:mm:ss' }}</p>
          <a [routerLink]="['/chutes', fall.id]" (click)="api.alert.set(null)">Voir les détails</a>
          <button type="button" (click)="api.alert.set(null)">Fermer</button>
        </div>
      }
      @if (api.error()) { <p class="error">{{ api.error() }}</p> }
    </div>
    <main><router-outlet /></main>
  `,
})
export class AppComponent {
  api = inject(ApiService);
}
