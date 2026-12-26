import { DatePipe } from '@angular/common';
import { Component, OnInit, inject, signal } from '@angular/core';
import { Profile, UserStatus } from '../../core/models/profile.model';
import { BodyMeasurement, WorkoutLog } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';

@Component({
  selector: 'app-trainer-students',
  standalone: true,
  imports: [DatePipe],
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1.25rem;">
      <div>
        <h1 style="margin: 0; font-size: 1.4rem;">Gestión de alumnos</h1>
        <p class="muted" style="margin: 0.25rem 0 0; font-size: 0.9rem;">
          Aprueba nuevos registros, activa/desactiva accesos y revisa el progreso de cada alumno.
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
      <div style="display: grid; gap: 0.85rem;">
        @for (s of students(); track s.id) {
          <div class="card">
            <div style="display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 1rem;">
              <div>
                <div style="font-weight: 600;">{{ s.full_name }}</div>
                <div class="muted" style="font-size: 0.85rem;">{{ s.email }}</div>
              </div>

              <div style="display: flex; flex-wrap: wrap; align-items: center; gap: 0.65rem;">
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

                <button class="btn btn-secondary" type="button" (click)="toggleProgress(s.id)">
                  {{ selectedStudentId() === s.id ? 'Ocultar progreso' : 'Ver progreso' }}
                </button>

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

            @if (selectedStudentId() === s.id) {
              <div style="margin-top: 1rem; border-top: 1px solid var(--border); padding-top: 1rem;">
                @if (loadingProgress()) {
                  <div class="muted" style="font-size: 0.88rem;">Cargando historial...</div>
                } @else {
                  <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: 1rem;">
                    <div>
                      <strong style="font-size: 0.92rem;">Últimos entrenamientos</strong>
                      @if (studentLogs().length === 0) {
                        <p class="muted" style="font-size: 0.84rem;">Sin sesiones registradas.</p>
                      } @else {
                        <div style="display: grid; gap: 0.45rem; margin-top: 0.5rem;">
                          @for (log of studentLogs(); track log.id) {
                            <div style="background: var(--surface-2); padding: 0.55rem 0.75rem; border-radius: 8px; font-size: 0.83rem;">
                              <div><strong>{{ log.routine_day?.name ?? 'Sesión' }}</strong></div>
                              <div class="muted">
                                {{ log.performed_at | date: 'dd/MM/yyyy' }} ·
                                {{ log.workout_set_logs?.length ?? 0 }} series
                              </div>
                            </div>
                          }
                        </div>
                      }
                    </div>

                    <div>
                      <strong style="font-size: 0.92rem;">Últimas medidas y peso</strong>
                      @if (studentMeasurements().length === 0) {
                        <p class="muted" style="font-size: 0.84rem;">Sin medidas registradas.</p>
                      } @else {
                        <div style="display: grid; gap: 0.45rem; margin-top: 0.5rem;">
                          @for (m of studentMeasurements(); track m.id) {
                            <div style="background: var(--surface-2); padding: 0.55rem 0.75rem; border-radius: 8px; font-size: 0.83rem;">
                              <div>
                                <strong>{{ m.measured_at | date: 'dd/MM/yyyy' }}</strong>
                                @if (m.weight_kg !== null) {
                                  · {{ m.weight_kg }} kg
                                }
                              </div>
                              @if (m.waist_cm !== null || m.chest_cm !== null) {
                                <div class="muted">
                                  @if (m.waist_cm !== null) { Cintura: {{ m.waist_cm }}cm }
                                  @if (m.chest_cm !== null) { · Pecho: {{ m.chest_cm }}cm }
                                </div>
                              }
                            </div>
                          }
                        </div>
                      }
                    </div>
                  </div>
                }
              </div>
            }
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

  readonly selectedStudentId = signal<string | null>(null);
  readonly loadingProgress = signal(false);
  readonly studentLogs = signal<WorkoutLog[]>([]);
  readonly studentMeasurements = signal<BodyMeasurement[]>([]);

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

  async toggleProgress(studentId: string): Promise<void> {
    if (this.selectedStudentId() === studentId) {
      this.selectedStudentId.set(null);
      return;
    }

    this.selectedStudentId.set(studentId);
    this.loadingProgress.set(true);

    const [{ data: logs }, { data: measures }] = await Promise.all([
      this.supabase
        .from('workout_logs')
        .select('*, routine_day:routine_days(id, name), workout_set_logs(id)')
        .eq('student_id', studentId)
        .order('performed_at', { ascending: false })
        .limit(5),
      this.supabase
        .from('body_measurements')
        .select('*')
        .eq('student_id', studentId)
        .order('measured_at', { ascending: false })
        .limit(5),
    ]);

    this.studentLogs.set((logs ?? []) as WorkoutLog[]);
    this.studentMeasurements.set((measures ?? []) as BodyMeasurement[]);
    this.loadingProgress.set(false);
  }
}
