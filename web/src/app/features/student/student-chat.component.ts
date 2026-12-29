import { Component, OnInit, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { ChatService } from '../../core/services/chat.service';
import { ChatThreadComponent } from '../../shared/chat-thread/chat-thread.component';

@Component({
  selector: 'app-student-chat',
  standalone: true,
  imports: [ChatThreadComponent],
  template: `
    <h1 style="margin: 0 0 0.75rem; font-size: 1.35rem;">Chat con tu entrenador</h1>

    @if (loading()) {
      <div class="card muted">Conectando al chat...</div>
    } @else if (!trainerId()) {
      <div class="card muted">No se encontró un entrenador activo todavía.</div>
    } @else {
      <app-chat-thread
        [myId]="myId()"
        [peerId]="trainerId()!"
        [peerName]="trainerName()"
        [peerAvatarUrl]="trainerAvatarUrl()"
        peerRoleLabel="Entrenador"
        [notificationTitle]="'Mensaje de ' + (auth.profile()?.full_name ?? 'Alumno')"
      />
    }
  `,
})
export class StudentChatComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly chatService = inject(ChatService);

  readonly loading = signal(true);
  readonly myId = signal('');
  readonly trainerId = signal<string | null>(null);
  readonly trainerName = signal('Entrenador');
  readonly trainerAvatarUrl = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    this.myId.set(this.auth.session()?.user.id ?? '');
    const trainers = await this.chatService.getActiveTrainers();
    if (trainers[0]) {
      this.trainerId.set(trainers[0].id);
      this.trainerName.set(trainers[0].full_name);
      this.trainerAvatarUrl.set(trainers[0].avatar_url);
    }
    this.loading.set(false);
  }
}
