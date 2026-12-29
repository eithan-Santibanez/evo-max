import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/notifications/notification.service';
import { AvatarComponent } from '../../shared/avatar/avatar.component';

@Component({
  selector: 'app-trainer-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe, AvatarComponent],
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
    .header-top {
      display: flex;
      flex-direction: column;
    }
    .mobile-actions {
      display: none;
    }
    .desktop-actions {
      display: grid;
      gap: 0.5rem;
      margin-top: 1rem;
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
      white-space: nowrap;
      border: 1px solid transparent;
      transition: background 0.15s ease, color 0.15s ease, border-color 0.15s ease;
    }
    .nav a:hover {
      background: var(--surface-2);
      color: var(--text);
    }
    .nav a.active {
      background: var(--badge-active-bg);
      color: var(--primary);
      border-color: rgba(34, 197, 94, 0.3);
      font-weight: 600;
    }
    .main {
      padding: 1.5rem;
      max-width: 1100px;
      width: 100%;
    }
    @media (max-width: 768px) {
      .shell {
        grid-template-columns: 1fr;
        grid-template-rows: auto 1fr;
      }
      .sidebar {
        border-right: none;
        border-bottom: 1px solid var(--border);
        padding: 0.75rem 1rem 0.65rem;
        position: sticky;
        top: 0;
        z-index: 20;
      }
      .header-top {
        flex-direction: row;
        align-items: center;
        justify-content: space-between;
        gap: 0.5rem;
      }
      .brand {
        margin-bottom: 0;
      }
      .mobile-actions {
        display: flex;
        align-items: center;
        gap: 0.4rem;
      }
      .mobile-actions .btn {
        padding: 0.45rem 0.7rem;
        font-size: 0.8rem;
      }
      .desktop-actions {
        display: none;
      }
      .nav {
        flex-direction: row;
        overflow-x: auto;
        margin-top: 0.75rem;
        gap: 0.35rem;
        padding-bottom: 0.15rem;
      }
      .nav a {
        padding: 0.5rem 0.75rem;
        font-size: 0.86rem;
        flex: 1;
        text-align: center;
      }
      .main {
        padding: 1rem;
      }
    }
  `,
  template: `
    <div class="shell">
      <aside class="sidebar">
        <div>
          <div class="header-top">
            <div class="brand">
              <app-avatar
                [name]="auth.profile()?.full_name ?? 'Entrenador'"
                [avatarUrl]="auth.profile()?.avatar_url"
                size="sm"
              />
              <div>
                <div class="brand-name">EVOX Entrenador</div>
                <div class="muted" style="font-size: 0.78rem;">{{ auth.profile()?.full_name }}</div>
              </div>
            </div>

            <div class="mobile-actions">
              <button class="btn btn-secondary" type="button" (click)="toggleNotifications()">
                Avisos
                @if (notifService.unreadCount() > 0) {
                  <span class="badge badge-active">{{ notifService.unreadCount() }}</span>
                }
              </button>
              <a
                class="icon-btn"
                routerLink="/trainer/settings"
                aria-label="Ajustes"
                title="Ajustes"
              >
                <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <circle cx="12" cy="12" r="3"></circle>
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.11H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
                </svg>
              </a>
              <button class="btn btn-secondary" type="button" (click)="auth.signOut()">Salir</button>
            </div>
          </div>

          <nav class="nav">
            <a routerLink="/trainer/students" routerLinkActive="active">Alumnos</a>
            <a routerLink="/trainer/exercises" routerLinkActive="active">Ejercicios</a>
            <a routerLink="/trainer/routines" routerLinkActive="active">Rutinas</a>
            <a routerLink="/trainer/messages" routerLinkActive="active">Mensajes</a>
          </nav>

          @if (showNotifs()) {
            <div
              class="card"
              style="margin-top: 0.65rem; padding: 0.75rem; max-height: 220px; overflow-y: auto; font-size: 0.8rem;"
            >
              @if (notifService.notifications().length === 0) {
                <span class="muted">Sin avisos recientes.</span>
              } @else {
                @for (n of notifService.notifications(); track n.id) {
                  <div
                    style="padding: 0.45rem 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: start; gap: 0.5rem;"
                  >
                    <div style="flex: 1;">
                      <div style="font-weight: 600;">{{ n.title }}</div>
                      @if (n.body) {
                        <div class="muted">{{ n.body }}</div>
                      }
                      <div class="muted" style="font-size: 0.7rem;">
                        {{ n.created_at | date: 'dd/MM HH:mm' }}
                      </div>
                    </div>
                    <button
                      type="button"
                      aria-label="Eliminar aviso"
                      title="Eliminar aviso"
                      (click)="notifService.deleteNotification(n.id)"
                      style="background: var(--alert-error-bg); border: 1px solid var(--alert-error-border); color: var(--danger); border-radius: 6px; padding: 0.3rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;"
                    >
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                        <polyline points="3 6 5 6 21 6"></polyline>
                        <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path>
                        <path d="M10 11v6"></path>
                        <path d="M14 11v6"></path>
                        <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"></path>
                      </svg>
                    </button>
                  </div>
                }
              }
            </div>
          }
        </div>

        <div class="desktop-actions">
          <a class="btn btn-secondary btn-full" routerLink="/trainer/settings" style="text-decoration: none;">
            Ajustes y perfil
          </a>

          <button class="btn btn-secondary btn-full" type="button" (click)="toggleNotifications()">
            Avisos
            @if (notifService.unreadCount() > 0) {
              <span class="badge badge-active">{{ notifService.unreadCount() }}</span>
            }
          </button>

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
