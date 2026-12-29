import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { Profile } from '../../core/models/profile.model';
import { StudentsService } from '../../core/services/students.service';
import { ChatThreadComponent } from '../../shared/chat-thread/chat-thread.component';

@Component({
  selector: 'app-trainer-messages',
  standalone: true,
  imports: [ChatThreadComponent],
  styles: `
    .chat-grid {
      display: grid;
      grid-template-columns: 240px 1fr;
      gap: 1rem;
      min-height: 65dvh;
    }
    .student-list {
      display: flex;
      flex-direction: column;
      gap: 0.45rem;
    }
    .student-btn {
      text-align: left;
      padding: 0.7rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      cursor: pointer;
    }
    .student-btn.active {
      border-color: var(--primary);
      background: var(--surface-2);
    }
    @media (max-width: 768px) {
      .chat-grid {
        grid-template-columns: 1fr;
        min-height: auto;
        gap: 0.75rem;
      }
      .student-list {
        flex-direction: row;
        overflow-x: auto;
        padding-bottom: 0.25rem;
      }
      .student-btn {
        min-width: 170px;
        padding: 0.55rem 0.75rem;
      }
    }
  `,
  template: `
    <h1 style="margin: 0 0 0.35rem; font-size: 1.4rem;">Bandeja de mensajes</h1>
    <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
      Conversa en tiempo real con tus alumnos.
    </p>

    @if (students().length === 0) {
      <div class="card muted">Aún no hay alumnos registrados.</div>
    } @else {
      <div class="chat-grid">
        <div class="student-list">
          @for (s of students(); track s.id) {
            <button
              type="button"
              class="student-btn"
              [class.active]="selectedStudent()?.id === s.id"
              (click)="selectedStudent.set(s)"
            >
              <div style="font-weight: 600; font-size: 0.92rem;">{{ s.full_name }}</div>
              <div class="muted" style="font-size: 0.78rem;">{{ s.email }}</div>
            </button>
          }
        </div>

        @if (selectedStudent(); as student) {
          <app-chat-thread
            [myId]="myId()"
            [peerId]="student.id"
            [peerName]="student.full_name"
            [peerAvatarUrl]="student.avatar_url"
            peerRoleLabel="Alumno"
            notificationTitle="Nuevo mensaje del entrenador"
          />
        } @else {
          <div class="card muted" style="text-align: center; padding: 2rem;">
            Selecciona un alumno para ver el chat.
          </div>
        }
      </div>
    }
  `,
})
export class TrainerMessagesComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly studentsService = inject(StudentsService);

  readonly students = signal<Profile[]>([]);
  readonly selectedStudent = signal<Profile | null>(null);
  readonly myId = signal('');

  async ngOnInit(): Promise<void> {
    this.myId.set(this.auth.session()?.user.id ?? '');
    const { data } = await this.studentsService.list();
    this.students.set(data);
    if (data.length > 0) {
      this.selectedStudent.set(data[0]);
    }
  }
}
