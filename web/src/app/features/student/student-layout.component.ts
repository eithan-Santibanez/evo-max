import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-student-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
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
      padding: 1rem 1.25rem;
      border-bottom: 1px solid var(--border);
      background: var(--surface);
    }
    .content {
      flex: 1;
      padding: 1.25rem;
      padding-bottom: 5rem;
    }
    .bottom-nav {
      position: fixed;
      bottom: 0;
      left: 50%;
      transform: translateX(-50%);
      width: 100%;
      max-width: 680px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      background: var(--surface);
      border-top: 1px solid var(--border);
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
        <div class="brand" style="margin: 0;">
          <div class="brand-badge">EX</div>
          <div>
            <div class="brand-name" style="font-size: 1rem;">EVOX Training</div>
            <div class="muted" style="font-size: 0.78rem;">{{ auth.profile()?.full_name }}</div>
          </div>
        </div>
        <button class="btn btn-secondary" type="button" (click)="auth.signOut()">Salir</button>
      </header>

      <main class="content">
        <router-outlet />
      </main>

      <nav class="bottom-nav">
        <a routerLink="/student/routine" routerLinkActive="active">Mi Rutina</a>
        <a routerLink="/student/progress" routerLinkActive="active">Progreso</a>
        <a routerLink="/student/chat" routerLinkActive="active">Chat</a>
      </nav>
    </div>
  `,
})
export class StudentLayoutComponent {
  readonly auth = inject(AuthService);
}
