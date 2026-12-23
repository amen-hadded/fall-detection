import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';

export interface Person {
  id?: string;
  name: string;
  surname: string;
  age: number | null;
  email: string;
  phone: string;
  address: string;
  emergencyContact: string;
  emergencyPhone: string;
  healthStatus: string;
}

export interface Reading { ax: number; ay: number; az: number; temperature: number }

export interface Fall {
  id: string;
  etat: string;
  date: string;
  heure: string;
  person_id: string;
  readings?: Reading[];
  person?: Person | null;
}

@Injectable({ providedIn: 'root' })
export class ApiService {
  private http = inject(HttpClient);

  readonly falls = signal<Fall[]>([]);
  readonly people = signal<Person[]>([]);
  readonly alert = signal<Fall | null>(null);
  readonly error = signal('');

  private names = computed(() => new Map(this.people().map((p) => [p.id, `${p.name} ${p.surname}`])));

  constructor() {
    this.refresh();
    const stream = new EventSource('/api/falls/stream');
    // À chaque (re)connexion, on récupère ce qui a pu arriver entre-temps.
    stream.onopen = () => this.refresh();
    stream.onmessage = (event) => {
      this.alert.set(JSON.parse(event.data));
      this.refresh();
    };
  }

  refresh() {
    const error = () => this.error.set('Le serveur ne répond pas. Vérifiez qu’il est démarré.');
    this.http.get<Fall[]>('/api/falls').subscribe({
      next: (falls) => { this.falls.set(falls); this.error.set(''); }, error,
    });
    this.http.get<Person[]>('/api/people').subscribe({ next: (people) => this.people.set(people), error });
  }

  nameOf = (id: string) => this.names().get(id) ?? 'Personne inconnue';
  fall = (id: string) => this.http.get<Fall>(`/api/falls/${id}`);
  save = (person: Person) => person.id
    ? this.http.put<Person>(`/api/people/${person.id}`, person)
    : this.http.post<Person>('/api/people', person);
  remove = (id: string) => this.http.delete(`/api/people/${id}`);
}
