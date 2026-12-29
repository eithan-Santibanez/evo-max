import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { ProfileService } from '../../core/services/profile.service';
import { AvatarUploaderComponent } from '../../shared/avatar/avatar-uploader.component';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink, AvatarUploaderComponent],
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
      <div>
        <h1 style="margin: 0; font-size: 1.35rem;">Mi perfil</h1>
        <p class="muted" style="margin: 0.2rem 0 0; font-size: 0.86rem;">
          Foto y datos personales de tu cuenta.
        </p>
      </div>
      <a class="btn btn-secondary" routerLink="/student/settings" style="text-decoration: none;">
        Ajustes
      </a>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }
    @if (successMsg()) {
      <div class="alert alert-success">{{ successMsg() }}</div>
    }

    <div class="card">
      <app-avatar-uploader />

      <form [formGroup]="form" (ngSubmit)="save()">
        <div class="field">
          <label>Correo electrónico</label>
          <input type="email" [value]="auth.profile()?.email ?? ''" disabled />
        </div>

        <div class="field">
          <label for="pf-name">Nombre completo</label>
          <input id="pf-name" type="text" formControlName="full_name" />
        </div>

        <div class="field">
          <label for="pf-phone">Teléfono (opcional)</label>
          <input id="pf-phone" type="tel" formControlName="phone" placeholder="+56 9 ..." />
        </div>

        <div class="field">
          <label for="pf-birth">Fecha de nacimiento (opcional)</label>
          <input id="pf-birth" type="date" formControlName="birth_date" />
        </div>

        <button class="btn btn-primary btn-full" type="submit" [disabled]="saving()">
          {{ saving() ? 'Guardando...' : 'Guardar cambios' }}
        </button>
      </form>
    </div>

    <p class="muted" style="font-size: 0.82rem; margin-top: 0.9rem; text-align: center;">
      Para cambiar tema, notificaciones o eliminar tu cuenta, entra a
      <a routerLink="/student/settings">Ajustes</a>.
    </p>
  `,
})
export class StudentProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly profileService = inject(ProfileService);
  readonly auth = inject(AuthService);

  readonly saving = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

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

  async save(): Promise<void> {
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
}
