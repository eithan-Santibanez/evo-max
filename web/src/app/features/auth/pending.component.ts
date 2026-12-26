import { Component, inject } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-pending-approval',
  standalone: true,
  template: `
    <div class="auth-page">
      <div class="auth-card" style="text-align: center;">
        <div class="brand" style="justify-content: center;">
          <div class="brand-badge">EX</div>
          <div class="brand-name">EVOX Training</div>
        </div>

        @if (auth.profile()?.status === 'inactive') {
          <h1 style="font-size: 1.3rem; margin: 0 0 0.5rem;">Cuenta inactiva</h1>
          <p class="muted" style="font-size: 0.92rem; line-height: 1.5;">
            Tu cuenta se encuentra pausada o inactiva. Comunícate con tu entrenador para reactivar tu
            acceso.
          </p>
        } @else {
          <h1 style="font-size: 1.3rem; margin: 0 0 0.5rem;">Pendiente de aprobación</h1>
          <p class="muted" style="font-size: 0.92rem; line-height: 1.5;">
            Hola <strong>{{ auth.profile()?.full_name }}</strong
            >, tu registro fue recibido. Tu entrenador debe activar tu cuenta para que puedas ver tus
            rutinas.
          </p>
        }

        <div style="display: flex; gap: 0.75rem; margin-top: 1.5rem;">
          <a
            class="btn btn-primary btn-full"
            style="text-decoration: none;"
            href="https://wa.me/56979944121?text=Hola%2C%20necesito%20activar%20mi%20cuenta%20en%20EVOX%20Training."
            target="_blank"
            rel="noopener noreferrer"
          >
            Contactar al entrenador
          </a>
          <button class="btn btn-danger btn-full" type="button" (click)="auth.signOut()">
            Salir
          </button>
        </div>
      </div>
    </div>
  `,
})
export class PendingApprovalComponent {
  readonly auth = inject(AuthService);
}
