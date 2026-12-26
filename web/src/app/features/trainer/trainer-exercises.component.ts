import { Component } from '@angular/core';

@Component({
  selector: 'app-trainer-exercises',
  standalone: true,
  template: `
    <h1 style="margin: 0 0 0.4rem; font-size: 1.4rem;">Biblioteca de ejercicios</h1>
    <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
      Próximo módulo (Semanas 5–6): CRUD de ejercicios con enlaces de YouTube no listados.
    </p>
    <div class="card muted">Listo para implementar el catálogo de ejercicios.</div>
  `,
})
export class TrainerExercisesComponent {}
