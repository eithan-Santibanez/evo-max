import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AppTheme, PreferencesService } from '../../core/services/preferences.service';
import { ProfileService } from '../../core/services/profile.service';
import { AvatarUploaderComponent } from '../../shared/avatar/avatar-uploader.component';

@Component({
  selector: 'app-settings',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AvatarUploaderComponent],
  styles: `
    .section-stack {
      display: grid;
      gap: 1rem;
    }
    .theme-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 0.65rem;
    }
    .theme-option {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.35rem;
      padding: 0.75rem;
      border-radius: 10px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      cursor: pointer;
      text-align: left;
      transition: border-color 0.15s ease;
    }
    .theme-option.active {
      border-color: var(--primary);
      box-shadow: 0 0 0 1px var(--primary);
    }
    .swatch {
      width: 100%;
      height: 22px;
      border-radius: 6px;
      border: 1px solid rgba(128, 128, 128, 0.3);
    }
    .switch-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
    }
    @media (max-width: 520px) {
      .theme-grid {
        grid-template-columns: 1fr;
      }
    }
  `,
  template: `
    <h1 style="margin: 0 0 0.3rem; font-size: 1.35rem;">Ajustes</h1>
    <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.88rem;">
      Personaliza la apariencia, tu perfil y las preferencias de tu cuenta.
    </p>

    <div class="section-stack">
      <!-- 1. Apariencia -->
      <section class="card">
        <h2 style="margin: 0 0 0.35rem; font-size: 1.05rem;">Apariencia</h2>
        <p class="muted" style="margin: 0 0 0.85rem; font-size: 0.83rem;">
          Se guarda en este dispositivo. Por defecto usa el tema Intermedio.
        </p>

        <div class="theme-grid">
          @for (opt of themeOptions; track opt.value) {
            <button
              type="button"
              class="theme-option"
              [class.active]="preferences.theme() === opt.value"
              (click)="preferences.setTheme(opt.value)"
            >
              <span class="swatch" [style.background]="opt.previewBg"></span>
              <span style="font-weight: 600; font-size: 0.9rem;">{{ opt.label }}</span>
              <span class="muted" style="font-size: 0.76rem;">{{ opt.desc }}</span>
            </button>
          }
        </div>
      </section>

      <!-- 2. Perfil -->
      <section class="card">
        <h2 style="margin: 0 0 0.85rem; font-size: 1.05rem;">Perfil</h2>

        <app-avatar-uploader />

        @if (errorMsg()) {
          <div class="alert alert-error">{{ errorMsg() }}</div>
        }
        @if (successMsg()) {
          <div class="alert alert-success">{{ successMsg() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="saveProfile()">
          <div class="field">
            <label for="st-name">Nombre completo</label>
            <input id="st-name" type="text" formControlName="full_name" />
          </div>

          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.75rem;">
            <div class="field">
              <label for="st-phone">Teléfono (opcional)</label>
              <input id="st-phone" type="tel" formControlName="phone" placeholder="+56 9 ..." />
            </div>
            <div class="field">
              <label for="st-birth">Fecha de nacimiento</label>
              <input id="st-birth" type="date" formControlName="birth_date" />
            </div>
          </div>

          <button class="btn btn-primary" type="submit" [disabled]="saving()">
            {{ saving() ? 'Guardando...' : 'Guardar perfil' }}
          </button>
        </form>
      </section>

      <!-- 3. Notificaciones -->
      <section class="card">
        <h2 style="margin: 0 0 0.6rem; font-size: 1.05rem;">Notificaciones</h2>
        <label class="switch-row" style="cursor: pointer;">
          <div>
            <div style="font-weight: 600; font-size: 0.92rem;">Avisos dentro de la app</div>
            <div class="muted" style="font-size: 0.82rem;">
              Muestra el contador de avisos nuevos en el encabezado.
            </div>
          </div>
          <input
            type="checkbox"
            [checked]="preferences.inAppNotifications()"
            (change)="preferences.setInAppNotifications($any($event.target).checked)"
            style="width: 20px; height: 20px; accent-color: var(--primary);"
          />
        </label>
      </section>

      <!-- 4. Cuenta y privacidad -->
      <section class="card">
        <h2 style="margin: 0 0 0.75rem; font-size: 1.05rem;">Cuenta y privacidad</h2>

        <div class="field">
          <label>Correo electrónico</label>
          <input type="email" [value]="auth.profile()?.email ?? ''" disabled />
        </div>

        <div style="display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center;">
          <a class="btn btn-secondary" routerLink="/reset-password" style="text-decoration: none;">
            Cambiar contraseña
          </a>
        </div>

        @if (auth.profile()?.role === 'student') {
          <div style="margin-top: 1.25rem; padding-top: 1rem; border-top: 1px solid var(--border);">
            <div style="font-weight: 600; font-size: 0.92rem; color: var(--alert-error-text); margin-bottom: 0.3rem;">
              Zona de riesgo
            </div>
            <p class="muted" style="margin: 0 0 0.75rem; font-size: 0.83rem;">
              Elimina tu cuenta y todos tus datos de forma permanente.
            </p>

            @if (!confirmingDelete()) {
              <button
                class="btn btn-danger"
                type="button"
                (click)="confirmingDelete.set(true)"
              >
                Eliminar cuenta
              </button>
            } @else {
              <div style="display: flex; flex-wrap: wrap; gap: 0.6rem;">
                <button
                  class="btn btn-danger"
                  type="button"
                  [disabled]="deleting()"
                  (click)="deleteAccount()"
                >
                  {{ deleting() ? 'Eliminando...' : 'Sí, eliminar permanentemente' }}
                </button>
                <button
                  class="btn btn-secondary"
                  type="button"
                  [disabled]="deleting()"
                  (click)="confirmingDelete.set(false)"
                >
                  Cancelar
                </button>
              </div>
            }
          </div>
        }
      </section>
    </div>
  `,
})
export class SettingsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);
  readonly preferences = inject(PreferencesService);
  private readonly profileService = inject(ProfileService);

  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly confirmingDelete = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  readonly themeOptions: { value: AppTheme; label: string; desc: string; previewBg: string }[] = [
    { value: 'dark', label: 'Oscuro', desc: 'Contraste alto', previewBg: '#0b0d12' },
    { value: 'intermediate', label: 'Intermedio', desc: 'Gris grafito', previewBg: '#1b202b' },
    { value: 'light', label: 'Claro', desc: 'Fondo luminoso', previewBg: '#f3f5f9' },
  ];

  readonly form = this.fb.nonNullable.group({
    full_name: ['', [Validators.required, Validators.minLength(2)]],
    phone: [''],
    birth_date: [''],
  });

  ngOnInit(): void {
    const p = this.auth.profile();
    if (p) {
      this.form.patchValue({
        full_name: p.full_name,
        phone: p.phone ?? '',
        birth_date: p.birth_date ?? '',
      });
    }
  }

  async saveProfile(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId || this.form.invalid) {
      this.errorMsg.set('Ingresa un nombre válido.');
      return;
    }

    this.saving.set(true);
    this.errorMsg.set(null);
    this.successMsg.set(null);

    const v = this.form.getRawValue();
    const { error } = await this.profileService.updatePersonalData(userId, {
      full_name: v.full_name.trim(),
      phone: v.phone.trim() || null,
      birth_date: v.birth_date || null,
    });

    this.saving.set(false);
    if (error) {
      this.errorMsg.set(error);
      return;
    }
    this.successMsg.set('Perfil actualizado correctamente.');
  }

  async deleteAccount(): Promise<void> {
    this.deleting.set(true);
    this.errorMsg.set(null);

    const { error } = await this.profileService.deleteMyAccount();
    this.deleting.set(false);

    if (error) {
      this.errorMsg.set(error);
      return;
    }

    await this.auth.signOut();
  }
}
