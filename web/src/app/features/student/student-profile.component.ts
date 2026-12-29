import { Component, OnInit, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { SupabaseService } from '../../core/supabase/supabase.service';

@Component({
  selector: 'app-student-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  template: `
    <h1 style="margin: 0 0 0.35rem; font-size: 1.35rem;">Mi perfil</h1>
    <p class="muted" style="margin: 0 0 1.1rem; font-size: 0.88rem;">
      Actualiza tus datos personales o gestiona la privacidad de tu cuenta.
    </p>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }
    @if (successMsg()) {
      <div class="alert alert-success">{{ successMsg() }}</div>
    }

    <div class="card" style="margin-bottom: 1.25rem;">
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

    <div class="card" style="border-color: rgba(239, 68, 68, 0.35);">
      <h2 style="margin: 0 0 0.4rem; font-size: 1.05rem; color: #fca5a5;">
        Privacidad y eliminación de cuenta
      </h2>
      <p class="muted" style="margin: 0 0 1rem; font-size: 0.85rem; line-height: 1.45;">
        En cumplimiento con la Ley 21.719, puedes eliminar permanentemente tu cuenta junto con tu
        historial de entrenamientos, medidas y mensajes. Esta acción no se puede deshacer.
      </p>
      @if (!confirmingDelete()) {
        <button
          class="btn btn-danger btn-full"
          type="button"
          (click)="confirmingDelete.set(true)"
        >
          Eliminar mi cuenta y datos
        </button>
      } @else {
        <div style="display: flex; gap: 0.6rem;">
          <button
            class="btn btn-danger btn-full"
            type="button"
            [disabled]="deleting()"
            (click)="deleteAccount()"
          >
            {{ deleting() ? 'Eliminando...' : 'Sí, eliminar permanentemente' }}
          </button>
          <button
            class="btn btn-secondary btn-full"
            type="button"
            [disabled]="deleting()"
            (click)="confirmingDelete.set(false)"
          >
            Cancelar
          </button>
        </div>
      }
    </div>
  `,
})
export class StudentProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService).client;
  readonly auth = inject(AuthService);

  readonly saving = signal(false);
  readonly deleting = signal(false);
  readonly confirmingDelete = signal(false);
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
    const { error } = await this.supabase
      .from('profiles')
      .update({
        full_name: v.full_name.trim(),
        phone: v.phone.trim() || null,
        birth_date: v.birth_date || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    this.saving.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }

    await this.auth.loadProfile(userId);
    this.successMsg.set('Perfil actualizado correctamente.');
  }

  async deleteAccount(): Promise<void> {
    this.deleting.set(true);
    this.errorMsg.set(null);

    const { error } = await this.supabase.rpc('delete_my_account');
    this.deleting.set(false);

    if (error) {
      this.errorMsg.set(error.message);
      return;
    }

    await this.auth.signOut();
  }
}
