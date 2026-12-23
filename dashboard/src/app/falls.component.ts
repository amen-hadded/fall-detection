import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from './api.service';

@Component({
  imports: [DatePipe, RouterLink],
  template: `
    <div class="title">
      <h1>Historique des chutes</h1>
      <a class="button" href="/api/falls.csv" download>Exporter en CSV</a>
    </div>
    <label class="search">Rechercher une personne
      <input type="search" (input)="query.set($any($event.target).value)" />
    </label>
    <div class="scroll">
      <table>
        <thead><tr><th>Date</th><th>Personne</th><th>Détectée par</th><th></th></tr></thead>
        <tbody>
          @for (fall of shown(); track fall.id) {
            <tr>
              <td>{{ fall.date | date: 'd MMM yyyy, HH:mm:ss' }}</td>
              <td>{{ api.nameOf(fall.person_id) }}</td>
              <td>{{ fall.etat === 'Chute' ? 'Caméra' : 'Bracelet' }}</td>
              <td><a [routerLink]="['/chutes', fall.id]">Détails</a></td>
            </tr>
          } @empty { <tr><td colspan="4">Aucune chute à afficher.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class FallsComponent {
  api = inject(ApiService);
  query = signal('');
  shown = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.api.falls().filter((f) => this.api.nameOf(f.person_id).toLowerCase().includes(query));
  });
}
