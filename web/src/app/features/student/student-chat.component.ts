import { DatePipe } from '@angular/common';
import { Component, ElementRef, OnDestroy, OnInit, effect, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RealtimeChannel } from '@supabase/supabase-js';
import { AuthService } from '../../core/auth/auth.service';
import { ChatMessage } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';

@Component({
  selector: 'app-student-chat',
  standalone: true,
  imports: [FormsModule, DatePipe],
  styles: `
    .chat-box {
      display: flex;
      flex-direction: column;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      min-height: 65dvh;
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
      max-width: 80%;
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
  `,
  template: `
    <h1 style="margin: 0 0 0.75rem; font-size: 1.35rem;">Chat con tu entrenador</h1>

    @if (loading()) {
      <div class="card muted">Conectando al chat...</div>
    } @else if (!trainerId) {
      <div class="card muted">No se encontró un entrenador activo todavía.</div>
    } @else {
      <div class="chat-box">
        <div style="padding: 0.8rem 1rem; border-bottom: 1px solid var(--border); font-weight: 600;">
          {{ trainerName }}
        </div>

        <div #messagesContainer class="messages-scroll">
          @if (messages().length === 0) {
            <div class="muted" style="margin: auto; font-size: 0.88rem;">
              Escribe un mensaje para iniciar la conversación.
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
      </div>
    }
  `,
})
export class StudentChatComponent implements OnInit, OnDestroy {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal(true);
  readonly sending = signal(false);
  readonly messagesContainer = viewChild<ElementRef<HTMLDivElement>>('messagesContainer');

  draft = '';
  myId = '';
  trainerId: string | null = null;
  trainerName = 'Entrenador';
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
    const { data: trainers } = await this.supabase.rpc('get_active_trainers');

    const trainer = (trainers as { id: string; full_name: string }[] | null)?.[0];
    if (trainer) {
      this.trainerId = trainer.id;
      this.trainerName = trainer.full_name;
      await this.loadMessages(trainer.id);
      this.subscribeRealtime(trainer.id);
    }
    this.loading.set(false);
  }

  private async loadMessages(trainerId: string): Promise<void> {
    const { data } = await this.supabase
      .from('messages')
      .select('*')
      .or(
        `and(sender_id.eq.${this.myId},receiver_id.eq.${trainerId}),and(sender_id.eq.${trainerId},receiver_id.eq.${this.myId})`
      )
      .order('created_at', { ascending: true });

    this.messages.set((data ?? []) as ChatMessage[]);

    await this.supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', trainerId)
      .eq('receiver_id', this.myId)
      .eq('is_read', false);
  }

  private subscribeRealtime(trainerId: string): void {
    this.channel = this.supabase
      .channel(`student-chat:${this.myId}`)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => {
          const msg = payload.new as ChatMessage;
          const belongs =
            (msg.sender_id === this.myId && msg.receiver_id === trainerId) ||
            (msg.sender_id === trainerId && msg.receiver_id === this.myId);

          if (belongs) {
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
    const content = this.draft.trim();
    if (!this.trainerId || !content || !this.myId) return;

    this.sending.set(true);
    const { data, error } = await this.supabase
      .from('messages')
      .insert({
        sender_id: this.myId,
        receiver_id: this.trainerId,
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
      user_id: this.trainerId,
      title: `Mensaje de ${this.auth.profile()?.full_name ?? 'Alumno'}`,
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
