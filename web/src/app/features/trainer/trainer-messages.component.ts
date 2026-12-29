import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RealtimeChannel } from '@supabase/supabase-js';
import { AuthService } from '../../core/auth/auth.service';
import { Profile } from '../../core/models/profile.model';
import { ChatMessage } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';

@Component({
  selector: 'app-trainer-messages',
  standalone: true,
  imports: [FormsModule, DatePipe],
  styles: `
    .chat-grid {
      display: grid;
      grid-template-columns: 240px 1fr;
      gap: 1rem;
      min-height: 70dvh;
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
    .chat-box {
      display: flex;
      flex-direction: column;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
    }
    .messages-scroll {
      flex: 1;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      max-height: 55dvh;
      overflow-y: auto;
    }
    .bubble {
      max-width: 78%;
      padding: 0.65rem 0.9rem;
      border-radius: 10px;
      font-size: 0.9rem;
      line-height: 1.4;
    }
    .bubble.mine {
      align-self: flex-end;
      background: var(--primary);
      color: #05220f;
    }
    .bubble.theirs {
      align-self: flex-start;
      background: var(--surface-2);
      border: 1px solid var(--border);
    }
    .composer {
      display: flex;
      gap: 0.5rem;
      padding: 0.85rem;
      border-top: 1px solid var(--border);
      background: var(--surface-2);
    }
    .composer input {
      flex: 1;
      padding: 0.65rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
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
      .messages-scroll {
        height: 46dvh;
        max-height: 46dvh;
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
              (click)="selectStudent(s)"
            >
              <div style="font-weight: 600; font-size: 0.92rem;">{{ s.full_name }}</div>
              <div class="muted" style="font-size: 0.78rem;">{{ s.email }}</div>
            </button>
          }
        </div>

        <div class="chat-box">
          @if (!selectedStudent()) {
            <div class="muted" style="padding: 2rem; text-align: center;">
              Selecciona un alumno para ver el chat.
            </div>
          } @else {
            <div style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--border); font-weight: 600;">
              {{ selectedStudent()!.full_name }}
            </div>

            <div #messagesContainer class="messages-scroll">
              @if (messages().length === 0) {
                <div class="muted" style="margin: auto; font-size: 0.88rem;">
                  No hay mensajes aún. Escribe el primero.
                </div>
              } @else {
                @for (m of messages(); track m.id) {
                  <div class="bubble" [class.mine]="m.sender_id === myId" [class.theirs]="m.sender_id !== myId">
                    <div>{{ m.content }}</div>
                    <div style="font-size: 0.7rem; opacity: 0.75; margin-top: 0.25rem; text-align: right;">
                      {{ m.created_at | date: 'HH:mm' }}
                    </div>
                  </div>
                }
              }
            </div>

            <form class="composer" (ngSubmit)="send()">
              <input
                type="text"
                [(ngModel)]="draft"
                name="draft"
                placeholder="Escribe un mensaje..."
              />
              <button class="btn btn-primary" type="submit" [disabled]="sending() || !draft.trim()">
                Enviar
              </button>
            </form>
          }
        </div>
      </div>
    }
  `,
})
export class TrainerMessagesComponent implements OnInit, OnDestroy {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly students = signal<Profile[]>([]);
  readonly selectedStudent = signal<Profile | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly sending = signal(false);
  readonly messagesContainer = viewChild<ElementRef<HTMLDivElement>>('messagesContainer');

  draft = '';
  myId = '';
  private channel: RealtimeChannel | null = null;

  constructor() {
    effect(() => {
      this.messages();
      queueMicrotask(() => {
        const el = this.messagesContainer()?.nativeElement;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      });
    });
  }

  async ngOnInit(): Promise<void> {
    this.myId = this.auth.session()?.user.id ?? '';
    const { data } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('full_name', { ascending: true });

    const list = (data ?? []) as Profile[];
    this.students.set(list);
    if (list.length > 0) {
      await this.selectStudent(list[0]);
    }
    this.subscribeRealtime();
  }

  async selectStudent(student: Profile): Promise<void> {
    this.selectedStudent.set(student);
    await this.loadMessages(student.id);
  }

  async loadMessages(studentId: string): Promise<void> {
    if (!this.myId) return;
    const { data } = await this.supabase
      .from('messages')
      .select('*')
      .or(
        `and(sender_id.eq.${this.myId},receiver_id.eq.${studentId}),and(sender_id.eq.${studentId},receiver_id.eq.${this.myId})`
      )
      .order('created_at', { ascending: true });

    this.messages.set((data ?? []) as ChatMessage[]);

    await this.supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', studentId)
      .eq('receiver_id', this.myId)
      .eq('is_read', false);
  }

  private subscribeRealtime(): void {
    if (!this.myId) return;
    this.channel = this.supabase
      .channel(`trainer-chat:${this.myId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as ChatMessage;
          const activeStudentId = this.selectedStudent()?.id;
          if (!activeStudentId) return;

          const belongsToActive =
            (msg.sender_id === this.myId && msg.receiver_id === activeStudentId) ||
            (msg.sender_id === activeStudentId && msg.receiver_id === this.myId);

          if (belongsToActive) {
            this.messages.update((curr) =>
              curr.some((m) => m.id === msg.id) ? curr : [...curr, msg]
            );
            if (msg.receiver_id === this.myId && !msg.is_read) {
              void this.supabase
                .from('messages')
                .update({ is_read: true })
                .eq('id', msg.id);
            }
          }
        }
      )
      .subscribe();
  }

  async send(): Promise<void> {
    const target = this.selectedStudent();
    const content = this.draft.trim();
    if (!target || !content || !this.myId) return;

    this.sending.set(true);
    const { data, error } = await this.supabase
      .from('messages')
      .insert({
        sender_id: this.myId,
        receiver_id: target.id,
        content,
      })
      .select()
      .single();

    this.sending.set(false);
    if (error || !data) return;

    this.draft = '';
    const msg = data as ChatMessage;
    this.messages.update((curr) => (curr.some((m) => m.id === msg.id) ? curr : [...curr, msg]));

    await this.supabase.from('notifications').insert({
      user_id: target.id,
      title: 'Nuevo mensaje del entrenador',
      body: content.slice(0, 80),
      type: 'message',
    });
  }

  ngOnDestroy(): void {
    if (this.channel) {
      this.supabase.removeChannel(this.channel);
    }
  }
}
