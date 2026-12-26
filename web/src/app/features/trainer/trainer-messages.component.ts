import { Component } from '@angular/core';

@Component({
  selector: 'app-trainer-messages',
  standalone: true,
  template: `
    <h1 style="margin: 0 0 0.4rem; font-size: 1.4rem;">Bandeja de mensajes</h1>
    <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
      Próximo módulo (Semanas 9–10): chat en tiempo real con Supabase Realtime.
    </p>
    <div class="card muted">Listo para implementar la mensajería con alumnos.</div>
  `,
})
export class TrainerMessagesComponent {}
