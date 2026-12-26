import { Component, OnInit, inject, signal } from '@angular/core';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { Profile, UserStatus } from '../../core/models/profile.model';

@Component({
  selector: 'app-trainer-students',
  standalone: true,
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
      <div>
        <h1 style="margin: 0; font-size: 1.4rem;">Gestión de alumnos</h1>
        <p class="muted" style="margin: 0.25rem 0 0; font-size: 0.9rem;">
          Aprueba nuevos registros o activa/desactiva el acceso de tus alumnos.
        </p>
      </div>
      <button class="btn btn-secondary" type="button" (click)="loadStudents()">Actualizar</button>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="card muted">Cargando alumnos...</div>
    } @else if (students().length === 0) {
      <div class="card muted">Aún no hay alumnos registrados.</div>
    } @else {
      <div style="display: grid; gap: 0.75rem;">
        @for (s of students(); track s.id) {
          <div
            class="card"
            style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;"
          >
            <div>
              <div style="font-weight: 600;">{{ s.full_name }}</div>
              <div class="muted" style="font-size: 0.85rem;">{{ s.email }}</div>
            </div>

            <div style="display: flex; align-items: center; gap: 0.65rem;">
              <span
                class="badge"
                [class.badge-active]="s.status === 'active'"
                [class.badge-pending]="s.status === 'pending'"
                [class.badge-inactive]="s.status === 'inactive'"
              >
                {{
                  s.status === 'active'
                    ? 'Activo'
                    : s.status === 'pending'
                      ? 'Pendiente'
                      : 'Inactivo'
                }}
              </span>

              @if (s.status !== 'active') {
                <button
                  class="btn btn-primary"
                  type="button"
                  (click)="updateStatus(s.id, 'active')"
                >
                  Aprobar / Activar
                </button>
              } @else {
                <button
                  class="btn btn-danger"
                  type="button"
                  (click)="updateStatus(s.id, 'inactive')"
                >
                  Desactivar
                </button>
              }
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class TrainerStudentsComponent implements OnInit {
  private readonly supabase = inject(SupabaseService).client;

  readonly students = signal<Profile[]>([]);
  readonly loading = signal(true);
  readonly errorMsg = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    await this.loadStudents();
  }

  async loadStudents(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.students.set((data ?? []) as Profile[]);
  }

  async updateStatus(studentId: string, status: UserStatus): Promise<void> {
    const { error } = await this.supabase
      .from('profiles')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', studentId);

    if (error) {
      this.errorMsg.set(error.message);
      return;
    }

    this.students.update((list) =>
      list.map((s) => (s.id === studentId ? { ...s, status } : s))
    );
  }
}
