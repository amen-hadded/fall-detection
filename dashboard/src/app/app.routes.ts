import { Routes } from '@angular/router';

import { FallDetailComponent } from './fall-detail.component';
import { FallsComponent } from './falls.component';
import { HomeComponent } from './home.component';
import { PeopleComponent } from './people.component';

export const routes: Routes = [
  { path: '', component: HomeComponent },
  { path: 'chutes', component: FallsComponent },
  { path: 'chutes/:id', component: FallDetailComponent },
  { path: 'personnes', component: PeopleComponent },
  { path: '**', redirectTo: '' },
];
