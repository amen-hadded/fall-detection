import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService } from './api.service';

@Component({
  imports: [DatePipe, RouterLink],
  template: `
    <h1>Vue d’ensemble</h1>
    <dl class="figures">
      <div><dt>Chutes sur 7 jours</dt><dd class="red">{{ recent() }}</dd></div>
      <div><dt>Chutes enregistrées</dt><dd>{{ api.falls().length }}</dd></div>
      <div><dt>Personnes suivies</dt><dd>{{ api.people().length }}</dd></div>
    </dl>
    <div class="columns">
      <section>
        <h2>Les 7 derniers jours</h2>
        <ol class="bars">
          @for (day of days(); track day.date.getTime()) {
            <li>
              <span>{{ day.count }}</span>
              <i [style.height.%]="(day.count / highest()) * 100"></i>
              <small>{{ day.date | date: 'EEE d' }}</small>
            </li>
          }
        </ol>
      </section>
      <section>
        <h2>Dernières chutes</h2>
        <ul class="recent">
          @for (fall of api.falls().slice(0, 5); track fall.id) {
            <li><a [routerLink]="['/chutes', fall.id]">{{ api.nameOf(fall.person_id) }}</a>
              <span>{{ fall.date | date: 'd MMM yyyy, HH:mm' }}</span></li>
          } @empty { <li>Aucune chute enregistrée.</li> }
        </ul>
      </section>
    </div>
  `,
})
export class HomeComponent {
  api = inject(ApiService);

  days = computed(() => {
    const falls = this.api.falls();
    return Array.from({ length: 7 }, (_, i) => {
      const date = new Date();
      date.setDate(date.getDate() - 6 + i);
      const key = date.toDateString();
      return { date, count: falls.filter((f) => new Date(f.date).toDateString() === key).length };
    });
  });
  recent = computed(() => this.days().reduce((sum, day) => sum + day.count, 0));
  highest = computed(() => Math.max(1, ...this.days().map((day) => day.count)));
}
