import { Component } from '@angular/core';

@Component({
  selector: 'app-student-routine',
  standalone: true,
  template: `
    <h1 style="margin: 0 0 0.4rem; font-size: 1.35rem;">Mi rutina</h1>
    <p class="muted" style="margin: 0 0 1rem; font-size: 0.9rem;">
      Aquí verás tu rutina asignada, videos de cada ejercicio y podrás registrar tus series.
    </p>
    <div class="card muted">Aún no tienes una rutina asignada.</div>
  `,
})
export class StudentRoutineComponent {}
