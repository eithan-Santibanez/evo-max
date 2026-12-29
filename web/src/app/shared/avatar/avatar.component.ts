import { Component, computed, input, signal } from '@angular/core';

@Component({
  selector: 'app-avatar',
  standalone: true,
  styles: `
    .avatar {
      border-radius: 50%;
      overflow: hidden;
      display: grid;
      place-items: center;
      background: rgba(34, 197, 94, 0.16);
      border: 1px solid rgba(34, 197, 94, 0.35);
      color: var(--primary);
      font-weight: 700;
      flex-shrink: 0;
      user-select: none;
    }
    .avatar img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }
    .sm {
      width: 34px;
      height: 34px;
      font-size: 0.78rem;
    }
    .md {
      width: 44px;
      height: 44px;
      font-size: 0.95rem;
    }
    .lg {
      width: 72px;
      height: 72px;
      font-size: 1.45rem;
    }
  `,
  template: `
    <div class="avatar" [class]="size()">
      @if (avatarUrl() && !imgError()) {
        <img [src]="avatarUrl()" [alt]="name()" (error)="imgError.set(true)" />
      } @else {
        <span>{{ initials() }}</span>
      }
    </div>
  `,
})
export class AvatarComponent {
  readonly name = input<string>('Usuario');
  readonly avatarUrl = input<string | null | undefined>(null);
  readonly size = input<'sm' | 'md' | 'lg'>('md');

  readonly imgError = signal(false);

  readonly initials = computed(() => {
    const parts = (this.name() || 'U').trim().split(/\s+/).filter(Boolean);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  });
}
