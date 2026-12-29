import { DatePipe } from '@angular/common';
import {
  Component,
  ElementRef,
  OnDestroy,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RealtimeChannel } from '@supabase/supabase-js';
import { ChatMessage } from '../../core/models/training.model';
import { ChatService } from '../../core/services/chat.service';
import { AvatarComponent } from '../avatar/avatar.component';

@Component({
  selector: 'app-chat-thread',
  standalone: true,
  imports: [FormsModule, DatePipe, AvatarComponent],
  styles: `
    .chat-box {
      display: flex;
      flex-direction: column;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: var(--radius);
      overflow: hidden;
      min-height: 60dvh;
    }
    .messages-scroll {
      flex: 1;
      padding: 1rem;
      display: flex;
      flex-direction: column;
      gap: 0.65rem;
      max-height: 54dvh;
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
    @media (max-width: 768px) {
      .messages-scroll {
        height: 46dvh;
        max-height: 46dvh;
      }
    }
  `,
  template: `
    <div class="chat-box">
      <div
        style="padding: 0.85rem 1rem; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 0.65rem;"
      >
        <app-avatar [name]="peerName()" [avatarUrl]="peerAvatarUrl()" size="sm" />
        <div>
          <div style="font-weight: 600;">{{ peerName() }}</div>
          @if (peerRoleLabel()) {
            <div class="muted" style="font-size: 0.75rem;">{{ peerRoleLabel() }}</div>
          }
        </div>
      </div>

      <div #messagesContainer class="messages-scroll">
        @if (messages().length === 0) {
          <div class="muted" style="margin: auto; font-size: 0.88rem;">
            No hay mensajes aún. Escribe el primero.
          </div>
        } @else {
          @for (m of messages(); track m.id) {
            <div
              class="bubble"
              [class.mine]="m.sender_id === myId()"
              [class.theirs]="m.sender_id !== myId()"
            >
              <div>{{ m.content }}</div>
              <div style="font-size: 0.7rem; opacity: 0.75; margin-top: 0.25rem; text-align: right;">
                {{ m.created_at | date: 'HH:mm' }}
              </div>
            </div>
          }
        }
      </div>

      <form class="composer" (ngSubmit)="send()">
        <input type="text" [(ngModel)]="draft" name="draft" placeholder="Escribe un mensaje..." />
        <button class="btn btn-primary" type="submit" [disabled]="sending() || !draft.trim()">
          Enviar
        </button>
      </form>
    </div>
  `,
})
export class ChatThreadComponent implements OnDestroy {
  private readonly chatService = inject(ChatService);

  readonly myId = input.required<string>();
  readonly peerId = input.required<string>();
  readonly peerName = input.required<string>();
  readonly peerAvatarUrl = input<string | null | undefined>(null);
  readonly peerRoleLabel = input<string | null>(null);
  readonly notificationTitle = input.required<string>();

  readonly messages = signal<ChatMessage[]>([]);
  readonly sending = signal(false);
  readonly messagesContainer = viewChild<ElementRef<HTMLDivElement>>('messagesContainer');

  draft = '';
  private channel: RealtimeChannel | null = null;
  private activeChannelKey = '';

  constructor() {
    effect(() => {
      const myId = this.myId();
      const peerId = this.peerId();
      if (!myId || !peerId) return;

      void this.loadThread(myId, peerId);
      this.ensureSubscribed(myId);
    });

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

  private async loadThread(myId: string, peerId: string): Promise<void> {
    const msgs = await this.chatService.getThread(myId, peerId);
    this.messages.set(msgs);
  }

  private ensureSubscribed(myId: string): void {
    const key = `chat-thread:${myId}:${this.peerId()}`;
    if (this.activeChannelKey === key && this.channel) return;

    this.chatService.removeChannel(this.channel);
    this.activeChannelKey = key;
    this.channel = this.chatService.subscribeToIncoming(key, (msg) => {
      const peerId = this.peerId();
      const belongs =
        (msg.sender_id === myId && msg.receiver_id === peerId) ||
        (msg.sender_id === peerId && msg.receiver_id === myId);

      if (!belongs) return;

      this.messages.update((curr) =>
        curr.some((m) => m.id === msg.id) ? curr : [...curr, msg]
      );
      if (msg.receiver_id === myId && !msg.is_read) {
        this.chatService.markRead(msg.id);
      }
    });
  }

  async send(): Promise<void> {
    const content = this.draft.trim();
    const myId = this.myId();
    const peerId = this.peerId();
    if (!content || !myId || !peerId) return;

    this.sending.set(true);
    const msg = await this.chatService.sendMessage({
      senderId: myId,
      receiverId: peerId,
      content,
      notificationTitle: this.notificationTitle(),
    });
    this.sending.set(false);

    if (!msg) return;
    this.draft = '';
    this.messages.update((curr) => (curr.some((m) => m.id === msg.id) ? curr : [...curr, msg]));
  }

  ngOnDestroy(): void {
    this.chatService.removeChannel(this.channel);
  }
}
