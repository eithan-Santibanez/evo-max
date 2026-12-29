import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="brand">
          <div class="brand-badge">EX</div>
          <div>
            <div class="brand-name">EVOX Training</div>
            <div class="muted" style="font-size: 0.8rem;">Nueva contraseña</div>
          </div>
        </div>

        <h1 style="font-size: 1.35rem; margin: 0 0 0.35rem;">Restablecer contraseña</h1>
        <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
          Ingresa tu nueva contraseña para acceder a tu cuenta.
        </p>

        @if (!auth.isAuthenticated() && !auth.loading()) {
          <div class="alert alert-error">
            Este enlace expiró o no es válido. Solicita uno nuevo desde el inicio de sesión.
          </div>
        } @else {
          @if (errorMsg()) {
            <div class="alert alert-error">{{ errorMsg() }}</div>
          }
          @if (successMsg()) {
            <div class="alert alert-success">{{ successMsg() }}</div>
          }

          <form [formGroup]="form" (ngSubmit)="onSubmit()">
            <div class="field">
              <label for="new-pass">Nueva contraseña</label>
              <input
                id="new-pass"
                type="password"
                formControlName="password"
                placeholder="Mínimo 6 caracteres"
              />
            </div>

            <div class="field">
              <label for="confirm-pass">Confirmar contraseña</label>
              <input
                id="confirm-pass"
                type="password"
                formControlName="confirm"
                placeholder="Repite la contraseña"
              />
            </div>

            <button class="btn btn-primary btn-full" type="submit" [disabled]="saving()">
              {{ saving() ? 'Guardando...' : 'Guardar nueva contraseña' }}
            </button>
          </form>
        }

        <p class="muted" style="text-align: center; margin: 1rem 0 0; font-size: 0.85rem;">
          <a routerLink="/login">Volver al inicio de sesión</a>
        </p>
      </div>
    </div>
  `,
})
export class ResetPasswordComponent {
  private readonly fb = inject(FormBuilder);
  readonly auth = inject(AuthService);

  readonly saving = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    password: ['', [Validators.required, Validators.minLength(6)]],
    confirm: ['', [Validators.required, Validators.minLength(6)]],
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.errorMsg.set('La contraseña debe tener al menos 6 caracteres.');
      return;
    }

    const { password, confirm } = this.form.getRawValue();
    if (password !== confirm) {
      this.errorMsg.set('Las contraseñas no coinciden.');
      return;
    }

    this.errorMsg.set(null);
    this.saving.set(true);

    const { error } = await this.auth.updatePassword(password);
    this.saving.set(false);

    if (error) {
      this.errorMsg.set(error);
      return;
    }

    this.successMsg.set('Contraseña actualizada. Redirigiendo...');
    setTimeout(() => {
      void this.auth.redirectByRole();
    }, 1000);
  }
}
