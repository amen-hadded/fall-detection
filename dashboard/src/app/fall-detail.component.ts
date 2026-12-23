import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ApiService, Fall } from './api.service';

const WIDTH = 600;
const HEIGHT = 220;

@Component({
  imports: [DatePipe, DecimalPipe, RouterLink],
  template: `
    <a routerLink="/chutes">Retour à l’historique</a>
    @if (missing()) { <p>Cette chute est introuvable.</p> }
    @if (fall(); as f) {
      <h1>Chute du {{ f.date | date: 'd MMMM yyyy à HH:mm:ss' }}</h1>
      <p>Détectée par {{ f.etat === 'Chute' ? 'la caméra' : 'le bracelet' }}.</p>
      <div class="columns">
        <section>
          <h2>Personne</h2>
          @if (f.person; as p) {
            <dl class="details">
              <dt>Nom</dt><dd>{{ p.name }} {{ p.surname }}, {{ p.age }} ans</dd>
              <dt>Téléphone</dt><dd>{{ p.phone || 'Non renseigné' }}</dd>
              <dt>Adresse</dt><dd>{{ p.address || 'Non renseignée' }}</dd>
              <dt>Contact d’urgence</dt><dd>{{ p.emergencyContact || 'Non renseigné' }} {{ p.emergencyPhone }}</dd>
              <dt>État de santé</dt><dd>{{ p.healthStatus || 'Non renseigné' }}</dd>
            </dl>
          } @else { <p>Cette personne n’est plus enregistrée.</p> }
        </section>
        <section>
          <h2>Accélération avant l’alerte</h2>
          @if (chart(); as c) {
            <svg [attr.viewBox]="'0 0 ' + width + ' ' + height" role="img" aria-label="Accélération sur les axes X, Y et Z">
              <line class="zero" x1="0" [attr.x2]="width" [attr.y1]="c.zero" [attr.y2]="c.zero" />
              @for (line of c.lines; track line.axis) { <polyline [attr.class]="line.axis" [attr.points]="line.points" /> }
            </svg>
            <p class="legend"><span class="ax">X</span><span class="ay">Y</span><span class="az">Z</span>
              de {{ c.min | number: '1.0-1' }} à {{ c.max | number: '1.0-1' }} m/s²,
              température {{ c.temperature | number: '1.0-1' }} °C</p>
          } @else { <p>Aucune mesure du bracelet pour cette chute.</p> }
        </section>
      </div>
    }
  `,
})
export class FallDetailComponent {
  id = input.required<string>();
  fall = signal<Fall | null>(null);
  missing = signal(false);
  width = WIDTH;
  height = HEIGHT;

  constructor() {
    const api = inject(ApiService);
    effect((onCleanup) => {
      this.fall.set(null);
      this.missing.set(false);
      const request = api.fall(this.id()).subscribe({
        next: (fall) => this.fall.set(fall),
        error: () => this.missing.set(true),
      });
      onCleanup(() => request.unsubscribe());
    });
  }

  chart = computed(() => {
    const readings = this.fall()?.readings ?? [];
    if (readings.length < 2) return null;
    const axes = ['ax', 'ay', 'az'] as const;
    const values = readings.flatMap((r) => axes.map((axis) => r[axis]));
    const min = Math.min(0, ...values);
    const max = Math.max(0, ...values);
    const y = (value: number) => HEIGHT - 5 - ((value - min) / (max - min || 1)) * (HEIGHT - 10);
    const x = (i: number) => (i / (readings.length - 1)) * WIDTH;
    return {
      min, max, zero: y(0), temperature: readings[readings.length - 1].temperature,
      lines: axes.map((axis) => ({ axis, points: readings.map((r, i) => `${x(i)},${y(r[axis])}`).join(' ') })),
    };
  });
}
