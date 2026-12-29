import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { Profile, UserStatus } from '../../core/models/profile.model';
import { BodyMeasurement, WorkoutLog } from '../../core/models/training.model';
import { MeasurementsService } from '../../core/services/measurements.service';
import { StudentsService } from '../../core/services/students.service';
import { WorkoutsService } from '../../core/services/workouts.service';
import { AvatarComponent } from '../../shared/avatar/avatar.component';

@Component({
  selector: 'app-trainer-students',
  standalone: true,
  imports: [DatePipe, AvatarComponent],
  styles: `
    .toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1.15rem;
    }
    .toolbar input,
    .toolbar select {
      padding: 0.6rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.9rem;
    }
    .toolbar input {
      flex: 1;
      min-width: 210px;
    }
    .student-card-head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .student-identity {
      display: flex;
      align-items: center;
      gap: 0.85rem;
      min-width: 0;
      flex: 1;
    }
    .student-actions {
      display: flex;
      align-items: center;
      gap: 0.55rem;
      flex-shrink: 0;
    }
    @media (max-width: 640px) {
      .student-card-head {
        flex-direction: column;
        align-items: stretch;
      }
      .student-actions {
        display: grid;
        grid-template-columns: 1fr 1fr;
        width: 100%;
      }
      .student-actions .btn {
        width: 100%;
      }
    }
  `,
  template: `
    <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem;">
      <div>
        <h1 style="margin: 0; font-size: 1.4rem;">Gestión de alumnos</h1>
        <p class="muted" style="margin: 0.25rem 0 0; font-size: 0.9rem;">
          Aprueba nuevos registros, activa/desactiva accesos y revisa el progreso de cada alumno.
        </p>
      </div>
      <button class="btn btn-secondary" type="button" (click)="loadStudents()">Actualizar</button>
    </div>

    <div class="toolbar">
      <input
        type="search"
        placeholder="Buscar por nombre o correo..."
        [value]="searchTerm()"
        (input)="searchTerm.set($any($event.target).value)"
      />
      <select [value]="statusFilter()" (change)="statusFilter.set($any($event.target).value)">
        <option value="">Todos los estados</option>
        <option value="active">Activos</option>
        <option value="pending">Pendientes</option>
        <option value="inactive">Inactivos</option>
      </select>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }

    @if (loading()) {
      <div class="card muted">Cargando alumnos...</div>
    } @else if (filteredStudents().length === 0) {
      <div class="card muted">No hay alumnos que coincidan con los filtros.</div>
    } @else {
      <div style="display: grid; gap: 0.85rem;">
        @for (s of filteredStudents(); track s.id) {
          <div class="card">
            <div class="student-card-head">
              <div class="student-identity">
                <app-avatar [name]="s.full_name" [avatarUrl]="s.avatar_url" size="md" />
                <div style="min-width: 0; flex: 1;">
                  <div style="display: flex; align-items: center; gap: 0.5rem; flex-wrap: wrap;">
                    <span style="font-weight: 600;">{{ s.full_name }}</span>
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
                  </div>
                  <div
                    class="muted"
                    style="font-size: 0.84rem; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;"
                  >
                    {{ s.email }}
                  </div>
                </div>
              </div>

              <div class="student-actions">
                <button class="btn btn-primary" type="button" (click)="toggleProgress(s.id)">
                  {{ selectedStudentId() === s.id ? 'Ocultar progreso' : 'Ver progreso' }}
                </button>

                @if (s.status !== 'active') {
                  <button
                    class="btn btn-secondary"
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
  private readonly studentsService = inject(StudentsService);
  private readonly workoutsService = inject(WorkoutsService);
  private readonly measurementsService = inject(MeasurementsService);

  readonly students = signal<Profile[]>([]);
  readonly loading = signal(true);
  readonly errorMsg = signal<string | null>(null);

  readonly searchTerm = signal('');
  readonly statusFilter = signal('');

  readonly selectedStudentId = signal<string | null>(null);
  readonly loadingProgress = signal(false);
  readonly studentLogs = signal<WorkoutLog[]>([]);
  readonly studentMeasurements = signal<BodyMeasurement[]>([]);

  readonly filteredStudents = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const status = this.statusFilter();

    return this.students().filter((s) => {
      const matchesStatus = !status || s.status === status;
      const matchesTerm =
        !term ||
        s.full_name.toLowerCase().includes(term) ||
        s.email.toLowerCase().includes(term);
      return matchesStatus && matchesTerm;
    });
  });

  async ngOnInit(): Promise<void> {
    await this.loadStudents();
  }

  async loadStudents(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    const { data, error } = await this.studentsService.list();

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error);
      return;
    }
    this.students.set(data);
  }

  async updateStatus(studentId: string, status: UserStatus): Promise<void> {
    const { error } = await this.studentsService.updateStatus(studentId, status);

    if (error) {
      this.errorMsg.set(error);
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

    const [logs, measuresRes] = await Promise.all([
      this.workoutsService.listRecent(studentId, 5),
      this.measurementsService.listByStudent(studentId, 5),
    ]);

    this.studentLogs.set(logs);
    this.studentMeasurements.set(measuresRes.data);
    this.loadingProgress.set(false);
  }
}
