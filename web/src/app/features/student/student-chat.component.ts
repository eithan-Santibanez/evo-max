import { Component } from '@angular/core';

@Component({
  selector: 'app-student-chat',
  standalone: true,
  template: `
    <h1 style="margin: 0 0 0.4rem; font-size: 1.35rem;">Chat con tu entrenador</h1>
    <p class="muted" style="margin: 0 0 1rem; font-size: 0.9rem;">
      Próximo módulo (Semanas 9–10): mensajería directa en tiempo real.
    </p>
    <div class="card muted">Listo para conectar con Supabase Realtime.</div>
  `,
})
export class StudentChatComponent {}
