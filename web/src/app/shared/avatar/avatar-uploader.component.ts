import { Component, inject, signal } from '@angular/core';
import { AuthService } from '../../core/auth/auth.service';
import { ProfileService } from '../../core/services/profile.service';
import { AvatarComponent } from './avatar.component';

@Component({
  selector: 'app-avatar-uploader',
  standalone: true,
  imports: [AvatarComponent],
  template: `
    <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 1rem; margin-bottom: 1rem;">
      <app-avatar
        [name]="auth.profile()?.full_name ?? 'Usuario'"
        [avatarUrl]="previewUrl() ?? auth.profile()?.avatar_url"
        size="lg"
      />

      <div style="flex: 1; min-width: 200px;">
        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
          <label class="btn btn-secondary" style="cursor: pointer; padding: 0.5rem 0.85rem; font-size: 0.85rem;">
            {{ uploading() ? 'Subiendo...' : auth.profile()?.avatar_url ? 'Cambiar foto' : 'Subir foto' }}
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp"
              hidden
              [disabled]="uploading()"
              (change)="onFileSelected($event)"
            />
          </label>

          @if (auth.profile()?.avatar_url) {
            <button
              class="btn btn-danger"
              type="button"
              style="padding: 0.5rem 0.85rem; font-size: 0.85rem;"
              [disabled]="uploading()"
              (click)="remove()"
            >
              Quitar
            </button>
          }
        </div>
        <div class="muted" style="font-size: 0.78rem; margin-top: 0.4rem;">
          JPG, PNG o WebP · 200×200 a 1024×1024 px (ideal 512×512) · Máx. 5 MB
        </div>
      </div>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }
    @if (successMsg()) {
      <div class="alert alert-success">{{ successMsg() }}</div>
    }
  `,
})
export class AvatarUploaderComponent {
  readonly auth = inject(AuthService);
  private readonly profileService = inject(ProfileService);

  readonly uploading = signal(false);
  readonly previewUrl = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  async onFileSelected(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    const userId = this.auth.session()?.user.id;
    if (!userId) return;

    this.errorMsg.set(null);
    this.successMsg.set(null);
    this.uploading.set(true);

    const localPreview = URL.createObjectURL(file);
    this.previewUrl.set(localPreview);

    const { error } = await this.profileService.uploadAvatar(userId, file);
    URL.revokeObjectURL(localPreview);
    this.previewUrl.set(null);
    this.uploading.set(false);

    if (error) {
      this.errorMsg.set(error);
      return;
    }

    this.successMsg.set('Foto de perfil actualizada.');
  }

  async remove(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) return;

    this.errorMsg.set(null);
    this.successMsg.set(null);
    this.uploading.set(true);

    const { error } = await this.profileService.removeAvatar(userId);
    this.uploading.set(false);

    if (error) {
      this.errorMsg.set(error);
      return;
    }
    this.successMsg.set('Foto de perfil eliminada.');
  }
}
