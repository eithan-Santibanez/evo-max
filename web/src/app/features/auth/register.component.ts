import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="brand">
          <div class="brand-badge">EX</div>
          <div>
            <div class="brand-name">EVOX Training</div>
            <div class="muted" style="font-size: 0.8rem;">Registro de alumno</div>
          </div>
        </div>

        <h1 style="font-size: 1.35rem; margin: 0 0 0.35rem;">Crear cuenta</h1>
        <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
          Tu entrenador aprobará tu acceso una vez que te registres.
        </p>

        @if (errorMsg()) {
          <div class="alert alert-error">{{ errorMsg() }}</div>
        }
        @if (successMsg()) {
          <div class="alert alert-success">{{ successMsg() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="fullName">Nombre completo</label>
            <input id="fullName" type="text" formControlName="fullName" placeholder="Ej. Camila Rojas" />
          </div>

          <div class="field">
            <label for="email">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" placeholder="tu@correo.com" />
          </div>

          <div class="field">
            <label for="password">Contraseña</label>
            <input
              id="password"
              type="password"
              formControlName="password"
              placeholder="Mínimo 6 caracteres"
            />
          </div>

          <label
            style="display: flex; align-items: flex-start; gap: 0.55rem; font-size: 0.83rem; color: var(--text-muted); margin-bottom: 1.1rem; cursor: pointer;"
          >
            <input type="checkbox" formControlName="privacyAccepted" style="margin-top: 0.2rem;" />
            <span>
              Acepto el tratamiento de mis datos personales (peso, medidas y registro de
              entrenamientos) para uso exclusivo de mi seguimiento en EVOX Training.
            </span>
          </label>

          <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
            {{ submitting() ? 'Creando cuenta...' : 'Registrarme' }}
          </button>
        </form>

        <p class="muted" style="text-align: center; margin: 1rem 0 0; font-size: 0.85rem;">
          ¿Ya tienes cuenta? <a routerLink="/login">Inicia sesión</a>
        </p>
      </div>
    </div>
  `,
})
export class RegisterComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly submitting = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
    privacyAccepted: [false, [Validators.requiredTrue]],
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.errorMsg.set(
        'Completa todos los campos y acepta el consentimiento de datos personales.'
      );
      return;
    }

    this.errorMsg.set(null);
    this.successMsg.set(null);
    this.submitting.set(true);

    const { fullName, email, password } = this.form.getRawValue();
    const { error, needsConfirmation } = await this.auth.signUp(email, password, fullName);
    this.submitting.set(false);

    if (error) {
      this.errorMsg.set(error);
      return;
    }

    if (needsConfirmation) {
      this.successMsg.set(
        'Cuenta creada. Revisa tu correo (y la carpeta de Spam si no lo ves) para confirmar tu cuenta y espera la aprobación de tu entrenador.'
      );
      this.form.reset();
    }
  }
}
