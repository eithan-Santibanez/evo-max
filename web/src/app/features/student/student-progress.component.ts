import { Component } from '@angular/core';

@Component({
  selector: 'app-student-progress',
  standalone: true,
  template: `
    <h1 style="margin: 0 0 0.4rem; font-size: 1.35rem;">Peso y medidas</h1>
    <p class="muted" style="margin: 0 0 1rem; font-size: 0.9rem;">
      Próximo módulo (Semanas 7–8): registro de peso, medidas corporales y gráfico de evolución.
    </p>
    <div class="card muted">Listo para registrar tu progreso físico.</div>
  `,
})
export class StudentProgressComponent {}
