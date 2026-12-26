import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-trainer-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  styles: `
    .shell {
      min-height: 100dvh;
      display: grid;
      grid-template-columns: 240px 1fr;
    }
    .sidebar {
      background: var(--surface);
      border-right: 1px solid var(--border);
      padding: 1.25rem;
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .nav {
      display: flex;
      flex-direction: column;
      gap: 0.35rem;
      margin-top: 1.25rem;
    }
    .nav a {
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      color: var(--text-muted);
      font-weight: 500;
      text-decoration: none;
    }
    .nav a.active,
    .nav a:hover {
      background: var(--surface-2);
      color: var(--text);
    }
    .main {
      padding: 1.5rem;
      max-width: 1100px;
      width: 100%;
    }
    @media (max-width: 768px) {
      .shell {
        grid-template-columns: 1fr;
      }
      .sidebar {
        border-right: none;
        border-bottom: 1px solid var(--border);
      }
      .nav {
        flex-direction: row;
        flex-wrap: wrap;
      }
    }
  `,
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div>
          <div class="brand">
            <div class="brand-badge">EX</div>
            <div>
              <div class="brand-name">EVOX Entrenador</div>
              <div class="muted" style="font-size: 0.78rem;">{{ auth.profile()?.full_name }}</div>
            </div>
          </div>

          <nav class="nav">
            <a routerLink="/trainer/students" routerLinkActive="active">Alumnos</a>
            <a routerLink="/trainer/exercises" routerLinkActive="active">Ejercicios</a>
            <a routerLink="/trainer/routines" routerLinkActive="active">Rutinas</a>
            <a routerLink="/trainer/messages" routerLinkActive="active">Mensajes</a>
          </nav>
        </div>

        <button
          class="btn btn-secondary btn-full"
          type="button"
          style="margin-top: 1rem;"
          (click)="auth.signOut()"
        >
          Cerrar sesión
        </button>
      </aside>

      <main class="main">
        <router-outlet />
      </main>
    </div>
  `,
})
export class TrainerLayoutComponent {
  readonly auth = inject(AuthService);
}
