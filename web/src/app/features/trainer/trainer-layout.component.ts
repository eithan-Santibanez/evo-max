import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/notifications/notification.service';

@Component({
  selector: 'app-trainer-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe],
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

        <div style="display: grid; gap: 0.5rem; margin-top: 1rem;">
          <button class="btn btn-secondary btn-full" type="button" (click)="toggleNotifications()">
            Avisos
            @if (notifService.unreadCount() > 0) {
              <span class="badge badge-active">{{ notifService.unreadCount() }}</span>
            }
          </button>

          @if (showNotifs()) {
            <div class="card" style="padding: 0.75rem; max-height: 220px; overflow-y: auto; font-size: 0.8rem;">
              @if (notifService.notifications().length === 0) {
                <span class="muted">Sin avisos recientes.</span>
              } @else {
                @for (n of notifService.notifications(); track n.id) {
                  <div style="padding: 0.4rem 0; border-bottom: 1px solid var(--border);">
                    <div style="font-weight: 600;">{{ n.title }}</div>
                    @if (n.body) {
                      <div class="muted">{{ n.body }}</div>
                    }
                    <div class="muted" style="font-size: 0.7rem;">
                      {{ n.created_at | date: 'dd/MM HH:mm' }}
                    </div>
                  </div>
                }
              }
            </div>
          }

          <button class="btn btn-secondary btn-full" type="button" (click)="auth.signOut()">
            Cerrar sesión
          </button>
        </div>
      </aside>

      <main class="main">
        <router-outlet />
      </main>
    </div>
  `,
})
export class TrainerLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly notifService = inject(NotificationService);
  readonly showNotifs = signal(false);

  async ngOnInit(): Promise<void> {
    await this.notifService.init();
  }

  async toggleNotifications(): Promise<void> {
    const next = !this.showNotifs();
    this.showNotifs.set(next);
    if (next) {
      await this.notifService.markAllRead();
    }
  }
}
