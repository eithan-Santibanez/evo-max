import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { NotificationService } from '../../core/notifications/notification.service';
import { AvatarComponent } from '../../shared/avatar/avatar.component';

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive, DatePipe, AvatarComponent],
  styles: `
    .student-shell {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
      max-width: 680px;
      margin: 0 auto;
    }
    .topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      padding: 0.85rem 1.15rem;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
      position: sticky;
      top: 0;
      z-index: 20;
    }
    .content {
      flex: 1;
      padding: 1.25rem;
      padding-bottom: 5.5rem;
    }
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 680px;
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      background: var(--nav-glass);
      backdrop-filter: blur(8px);
      border-top: 1px solid var(--border);
      padding-bottom: env(safe-area-inset-bottom);
      z-index: 20;
    }
    .bottom-nav a {
      text-align: center;
      padding: 0.9rem 0.5rem;
      color: var(--text-muted);
      font-size: 0.85rem;
      font-weight: 600;
      text-decoration: none;
    }
    .bottom-nav a.active {
      color: var(--primary);
    }
  `,
  template: `
    <div class="student-shell">
      <header class="topbar">
        <div class="brand" style="margin: 0; min-width: 0;">
          <app-avatar
            [name]="auth.profile()?.full_name ?? 'Alumno'"
            [avatarUrl]="auth.profile()?.avatar_url"
            size="sm"
          />
          <div style="min-width: 0;">
            <div class="brand-name" style="font-size: 0.98rem;">EVOX Training</div>
            <div
              class="muted"
              style="font-size: 0.76rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
            >
              {{ auth.profile()?.full_name }}
            </div>
          </div>
        </div>
        <div style="display: flex; gap: 0.45rem; align-items: center;">
          <button
            class="btn btn-secondary"
            type="button"
            style="padding: 0.48rem 0.75rem; font-size: 0.84rem;"
            (click)="toggleNotifications()"
          >
            Avisos
            @if (notifService.unreadCount() > 0) {
              <span class="badge badge-active">{{ notifService.unreadCount() }}</span>
            }
          </button>
          <a
            class="icon-btn"
            routerLink="/student/settings"
            aria-label="Ajustes"
            title="Ajustes"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
              <circle cx="12" cy="12" r="3"></circle>
              <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9c.26.6.77 1.02 1.42 1.11H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
            </svg>
          </a>
          <button
            class="btn btn-secondary"
            type="button"
            style="padding: 0.48rem 0.75rem; font-size: 0.84rem;"
            (click)="auth.signOut()"
          >
            Salir
          </button>
        </div>
      </header>

      @if (showNotifs()) {
        <div class="card" style="margin: 0.75rem 1.25rem 0; max-height: 220px; overflow-y: auto; font-size: 0.82rem;">
          @if (notifService.notifications().length === 0) {
            <span class="muted">Sin avisos recientes.</span>
          } @else {
            @for (n of notifService.notifications(); track n.id) {
              <div
                style="padding: 0.5rem 0; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: start; gap: 0.65rem;"
              >
                <div style="flex: 1;">
                  <div style="font-weight: 600;">{{ n.title }}</div>
                  @if (n.body) {
                    <div class="muted">{{ n.body }}</div>
                  }
                  <div class="muted" style="font-size: 0.72rem;">
                    {{ n.created_at | date: 'dd/MM HH:mm' }}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Eliminar aviso"
                  title="Eliminar aviso"
                  (click)="notifService.deleteNotification(n.id)"
                  style="background: var(--alert-error-bg); border: 1px solid var(--alert-error-border); color: var(--danger); border-radius: 6px; padding: 0.35rem; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;"
                >
                  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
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

      <main class="content">
        <router-outlet />
      </main>

      <nav class="bottom-nav">
        <a routerLink="/student/routine" routerLinkActive="active">Mi Rutina</a>
        <a routerLink="/student/progress" routerLinkActive="active">Progreso</a>
        <a routerLink="/student/chat" routerLinkActive="active">Chat</a>
        <a routerLink="/student/profile" routerLinkActive="active">Perfil</a>
      </nav>
    </div>
  `,
})
export class StudentLayoutComponent implements OnInit {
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
