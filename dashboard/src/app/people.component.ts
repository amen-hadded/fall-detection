import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { ApiService, Person } from './api.service';

const empty = (): Person => ({
  name: '', surname: '', age: null, email: '', phone: '', address: '',
  emergencyContact: '', emergencyPhone: '', healthStatus: '',
});

@Component({
  imports: [FormsModule],
  template: `
    <div class="title">
      <h1>Personnes suivies</h1>
      @if (!form()) { <button type="button" (click)="open()">Ajouter une personne</button> }
    </div>
    @if (form(); as p) {
      <form (ngSubmit)="save(p)">
        <h2>{{ p.id ? 'Modifier la fiche' : 'Nouvelle personne' }}</h2>
        <div class="fields">
          <label>Prénom <input name="name" [(ngModel)]="p.name" required /></label>
          <label>Nom <input name="surname" [(ngModel)]="p.surname" required /></label>
          <label>Âge <input name="age" type="number" min="0" max="130" [(ngModel)]="p.age" required /></label>
          <label>E-mail <input name="email" type="email" [(ngModel)]="p.email" /></label>
          <label>Téléphone <input name="phone" type="tel" [(ngModel)]="p.phone" /></label>
          <label>Adresse <input name="address" [(ngModel)]="p.address" /></label>
          <label>Contact d’urgence <input name="contact" [(ngModel)]="p.emergencyContact" /></label>
          <label>Téléphone d’urgence <input name="contactPhone" type="tel" [(ngModel)]="p.emergencyPhone" /></label>
          <label>État de santé <input name="health" [(ngModel)]="p.healthStatus" /></label>
        </div>
        @if (error()) { <p class="error">{{ error() }}</p> }
        <button type="submit">Enregistrer</button>
        <button type="button" class="plain" (click)="form.set(null)">Annuler</button>
      </form>
    }
    <div class="scroll">
      <table>
        <thead><tr><th>Nom</th><th>Âge</th><th>Téléphone</th><th>Contact d’urgence</th><th></th></tr></thead>
        <tbody>
          @for (p of api.people(); track p.id) {
            <tr>
              <td>{{ p.name }} {{ p.surname }}</td><td>{{ p.age }}</td><td>{{ p.phone }}</td>
              <td>{{ p.emergencyContact }} {{ p.emergencyPhone }}</td>
              <td class="actions">
                <button type="button" class="plain" (click)="open(p)">Modifier</button>
                <button type="button" class="plain" (click)="remove(p)">Supprimer</button>
              </td>
            </tr>
          } @empty { <tr><td colspan="5">Aucune personne enregistrée.</td></tr> }
        </tbody>
      </table>
    </div>
  `,
})
export class PeopleComponent {
  api = inject(ApiService);
  form = signal<Person | null>(null);
  error = signal('');

  open(person: Person = empty()) {
    this.error.set('');
    this.form.set({ ...person });
  }

  save(person: Person) {
    this.api.save(person).subscribe({
      next: () => { this.form.set(null); this.api.refresh(); },
      error: (e) => this.error.set(e.error?.error ?? 'L’enregistrement a échoué.'),
    });
  }

  remove(person: Person) {
    if (!confirm(`Supprimer la fiche de ${person.name} ${person.surname} ?`)) return;
    this.api.remove(person.id!).subscribe({
      next: () => this.api.refresh(),
      error: () => this.api.error.set('La suppression a échoué.'),
    });
  }
}
