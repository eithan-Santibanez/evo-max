import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  template: `
    <div class="auth-page">
      <div class="auth-card">
        <div class="brand">
          <div class="brand-badge">EX</div>
          <div>
            <div class="brand-name">EVOX Training</div>
            <div class="muted" style="font-size: 0.8rem;">Plataforma de entrenamiento</div>
          </div>
        </div>

        <h1 style="font-size: 1.35rem; margin: 0 0 0.35rem;">Iniciar sesión</h1>
        <p class="muted" style="margin: 0 0 1.25rem; font-size: 0.9rem;">
          Ingresa con tu cuenta de entrenador o alumno.
        </p>

        @if (errorMsg()) {
          <div class="alert alert-error">{{ errorMsg() }}</div>
        }
        @if (infoMsg()) {
          <div class="alert alert-success">{{ infoMsg() }}</div>
        }

        <form [formGroup]="form" (ngSubmit)="onSubmit()">
          <div class="field">
            <label for="email">Correo electrónico</label>
            <input id="email" type="email" formControlName="email" placeholder="tu@correo.com" />
          </div>

          <div class="field">
            <label for="password">Contraseña</label>
            <input id="password" type="password" formControlName="password" placeholder="••••••••" />
          </div>

          <button class="btn btn-primary btn-full" type="submit" [disabled]="submitting()">
            {{ submitting() ? 'Ingresando...' : 'Entrar' }}
          </button>
        </form>

        <div style="display: flex; justify-content: space-between; margin-top: 1rem; font-size: 0.85rem;">
          <button
            type="button"
            (click)="onResetPassword()"
            style="background: none; border: none; color: var(--text-muted); cursor: pointer; padding: 0;"
          >
            Olvidé mi contraseña
          </button>
          <a routerLink="/register">Crear cuenta</a>
        </div>
      </div>
    </div>
  `,
})
export class LoginComponent {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);

  readonly submitting = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly infoMsg = signal<string | null>(null);

  readonly form = this.fb.nonNullable.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]],
  });

  async onSubmit(): Promise<void> {
    if (this.form.invalid) {
      this.errorMsg.set('Completa un correo válido y una contraseña de al menos 6 caracteres.');
      return;
    }
    this.errorMsg.set(null);
    this.infoMsg.set(null);
    this.submitting.set(true);

    const { email, password } = this.form.getRawValue();
    const { error } = await this.auth.signIn(email, password);
    this.submitting.set(false);

    if (error) {
      this.errorMsg.set('Credenciales incorrectas o cuenta no confirmada.');
    }
  }

  async onResetPassword(): Promise<void> {
    const email = this.form.controls.email.value;
    if (!email || this.form.controls.email.invalid) {
      this.errorMsg.set('Escribe tu correo arriba primero para enviarte el enlace de recuperación.');
      return;
    }
    this.errorMsg.set(null);
    const { error } = await this.auth.resetPassword(email);
    if (error) {
      this.errorMsg.set(error);
    } else {
      this.infoMsg.set(
        'Si el correo existe, te enviamos un enlace para restablecer tu clave. Revisa también tu carpeta de Spam si no lo encuentras.'
      );
    }
  }
}
