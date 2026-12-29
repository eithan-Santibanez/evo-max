import { Component, OnInit, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Profile } from '../../core/models/profile.model';
import { Exercise, Routine } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';

interface DraftExercise {
  exercise_id: string;
  target_sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  rest_seconds: number;
  notes: string;
}

interface DraftDay {
  name: string;
  notes: string;
  exercises: DraftExercise[];
}

@Component({
  selector: 'app-trainer-routines',
  standalone: true,
  imports: [FormsModule],
  styles: `
    .header-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 0.75rem;
    }
    .day-box {
      border: 1px solid var(--border);
      background: var(--surface-2);
      border-radius: 10px;
      padding: 1rem;
      margin-bottom: 1rem;
    }
    .ex-row {
      display: grid;
      grid-template-columns: 2fr 70px 90px 80px 80px auto;
      gap: 0.5rem;
      align-items: center;
      margin-top: 0.65rem;
    }
    .ex-row input,
    .ex-row select {
      padding: 0.5rem 0.6rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.85rem;
      width: 100%;
    }
    @media (max-width: 768px) {
      .ex-row {
        grid-template-columns: 1fr 1fr;
      }
    }
  `,
  template: `
    <div class="header-row">
      <div>
        <h1 style="margin: 0; font-size: 1.4rem;">Rutinas</h1>
        <p class="muted" style="margin: 0.25rem 0 0; font-size: 0.9rem;">
          Crea rutinas por días, asígnalas a tus alumnos o duplícalas rápidamente.
        </p>
      </div>
      <button class="btn btn-primary" type="button" (click)="toggleBuilder()">
        {{ showBuilder() ? 'Cerrar constructor' : '+ Nueva rutina' }}
      </button>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }
    @if (successMsg()) {
      <div class="alert alert-success">{{ successMsg() }}</div>
    }

    @if (showBuilder()) {
      <div class="card" style="margin-bottom: 1.5rem;">
        <h2 style="margin: 0 0 1rem; font-size: 1.1rem;">Crear nueva rutina</h2>

        <div class="grid-2">
          <div class="field">
            <label>Título de la rutina</label>
            <input type="text" [(ngModel)]="draftTitle" placeholder="Ej. Hipertrofia 4 días" />
          </div>

          <div class="field">
            <label>Objetivo (opcional)</label>
            <input type="text" [(ngModel)]="draftGoal" placeholder="Ej. Ganancia muscular" />
          </div>

          <div class="field">
            <label>Asignar a alumno</label>
            <select [(ngModel)]="draftStudentId">
              <option value="">-- Guardar como plantilla sin alumno --</option>
              @for (s of students(); track s.id) {
                <option [value]="s.id">{{ s.full_name }} ({{ s.status }})</option>
              }
            </select>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin: 0.75rem 0;">
          <strong>Días de entrenamiento</strong>
          <button class="btn btn-secondary" type="button" (click)="addDay()">+ Agregar día</button>
        </div>

        @for (day of draftDays(); track $index; let dIdx = $index) {
          <div class="day-box">
            <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.5rem;">
              <input
                type="text"
                [(ngModel)]="day.name"
                placeholder="Ej. Día 1 - Torso"
                style="flex: 1; padding: 0.55rem 0.75rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-weight: 600;"
              />
              @if (draftDays().length > 1) {
                <button class="btn btn-danger" type="button" (click)="removeDay(dIdx)">
                  Quitar día
                </button>
              }
            </div>

            @for (ex of day.exercises; track $index; let eIdx = $index) {
              <div class="ex-row">
                <select [(ngModel)]="ex.exercise_id">
                  <option value="">-- Seleccionar ejercicio --</option>
                  @for (libEx of exercises(); track libEx.id) {
                    <option [value]="libEx.id">{{ libEx.name }} ({{ libEx.muscle_group }})</option>
                  }
                </select>
                <input type="number" [(ngModel)]="ex.target_sets" min="1" title="Series" placeholder="Series" />
                <input type="text" [(ngModel)]="ex.target_reps" title="Repeticiones" placeholder="10-12" />
                <input
                  type="number"
                  [(ngModel)]="ex.target_weight_kg"
                  step="0.5"
                  title="Carga sugerida (kg)"
                  placeholder="Kg"
                />
                <input
                  type="number"
                  [(ngModel)]="ex.rest_seconds"
                  step="15"
                  title="Descanso (seg)"
                  placeholder="Seg"
                />
                <button
                  class="btn btn-danger"
                  type="button"
                  aria-label="Quitar ejercicio"
                  (click)="removeExercise(dIdx, eIdx)"
                >
                  ×
                </button>
              </div>
            }

            <button
              class="btn btn-secondary"
              type="button"
              style="margin-top: 0.75rem; font-size: 0.85rem; padding: 0.45rem 0.8rem;"
              (click)="addExercise(dIdx)"
            >
              + Agregar ejercicio al día
            </button>
          </div>
        }

        <div style="display: flex; gap: 0.75rem; margin-top: 1rem;">
          <button class="btn btn-primary" type="button" [disabled]="saving()" (click)="saveRoutine()">
            {{ saving() ? 'Guardando rutina...' : 'Guardar y asignar' }}
          </button>
          <button class="btn btn-secondary" type="button" (click)="toggleBuilder()">Cancelar</button>
        </div>
      </div>
    }

    @if (loading()) {
      <div class="card muted">Cargando rutinas...</div>
    } @else if (routines().length === 0) {
      <div class="card muted">
        Aún no hay rutinas creadas. Crea ejercicios en la biblioteca y luego arma tu primera rutina.
      </div>
    } @else {
      <div style="display: grid; gap: 1rem;">
        @for (r of routines(); track r.id) {
          <div class="card">
            <div style="display: flex; flex-wrap: wrap; justify-content: space-between; align-items: start; gap: 1rem;">
              <div>
                <div style="display: flex; align-items: center; gap: 0.6rem; flex-wrap: wrap;">
                  <h3 style="margin: 0; font-size: 1.1rem;">{{ r.title }}</h3>
                  @if (r.is_template) {
                    <span class="badge badge-pending">Plantilla</span>
                  } @else if (r.is_active) {
                    <span class="badge badge-active">Activa</span>
                  } @else {
                    <span class="badge badge-inactive">Pausada</span>
                  }
                </div>
                <div class="muted" style="font-size: 0.85rem; margin-top: 0.3rem;">
                  @if (r.student) {
                    Alumno: <strong>{{ r.student.full_name }}</strong>
                  } @else {
                    Sin alumno asignado
                  }
                  @if (r.goal) {
                    · {{ r.goal }}
                  }
                </div>
              </div>

              <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                @if (!r.is_template) {
                  <button class="btn btn-secondary" type="button" (click)="toggleActive(r)">
                    {{ r.is_active ? 'Pausar' : 'Activar' }}
                  </button>
                }
                <button class="btn btn-secondary" type="button" (click)="openDuplicate(r.id)">
                  Duplicar
                </button>
                @if (confirmDeleteId() === r.id) {
                  <button class="btn btn-danger" type="button" (click)="deleteRoutine(r)">
                    ¿Confirmar?
                  </button>
                  <button
                    class="btn btn-secondary"
                    type="button"
                    (click)="confirmDeleteId.set(null)"
                  >
                    Cancelar
                  </button>
                } @else {
                  <button class="btn btn-danger" type="button" (click)="confirmDeleteId.set(r.id)">
                    Eliminar
                  </button>
                }
              </div>
            </div>

            @if (duplicatingId() === r.id) {
              <div
                style="margin-top: 0.85rem; padding: 0.85rem; border-radius: 8px; background: var(--surface-2); border: 1px solid var(--border); display: flex; flex-wrap: wrap; gap: 0.65rem; align-items: center;"
              >
                <span style="font-size: 0.86rem; font-weight: 600;">Duplicar para:</span>
                <select
                  [(ngModel)]="duplicateTargetStudentId"
                  style="flex: 1; min-width: 180px; padding: 0.5rem 0.65rem; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);"
                >
                  <option value="">Plantilla sin alumno</option>
                  @for (s of students(); track s.id) {
                    <option [value]="s.id">{{ s.full_name }}</option>
                  }
                </select>
                <button
                  class="btn btn-primary"
                  type="button"
                  [disabled]="saving()"
                  (click)="confirmDuplicate(r)"
                >
                  Confirmar copia
                </button>
                <button class="btn btn-secondary" type="button" (click)="duplicatingId.set(null)">
                  Cancelar
                </button>
              </div>
            }

            @if (r.routine_days?.length) {
              <div style="margin-top: 0.9rem; display: grid; gap: 0.5rem;">
                @for (d of r.routine_days; track d.id) {
                  <div style="background: var(--surface-2); padding: 0.65rem 0.85rem; border-radius: 8px; font-size: 0.88rem;">
                    <strong>{{ d.name }}</strong>
                    <span class="muted"> · {{ d.routine_exercises?.length ?? 0 }} ejercicios</span>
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
export class TrainerRoutinesComponent implements OnInit {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly routines = signal<Routine[]>([]);
  readonly students = signal<Profile[]>([]);
  readonly exercises = signal<Exercise[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showBuilder = signal(false);
  readonly duplicatingId = signal<string | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  draftTitle = '';
  draftGoal = '';
  draftStudentId = '';
  duplicateTargetStudentId = '';
  readonly draftDays = signal<DraftDay[]>([
    { name: 'Día 1 - Entrenamiento', notes: '', exercises: [] },
  ]);

  async ngOnInit(): Promise<void> {
    await Promise.all([this.loadRoutines(), this.loadCatalogs()]);
  }

  async loadCatalogs(): Promise<void> {
    const [{ data: studentsData }, { data: exData }] = await Promise.all([
      this.supabase
        .from('profiles')
        .select('*')
        .eq('role', 'student')
        .order('full_name', { ascending: true }),
      this.supabase.from('exercises').select('*').order('name', { ascending: true }),
    ]);

    this.students.set((studentsData ?? []) as Profile[]);
    this.exercises.set((exData ?? []) as Exercise[]);
  }

  async loadRoutines(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    const { data, error } = await this.supabase
      .from('routines')
      .select(
        `
        *,
        student:profiles!routines_student_id_fkey(id, full_name, email),
        routine_days(
          *,
          routine_exercises(
            *,
            exercise:exercises(*)
          )
        )
      `
      )
      .order('created_at', { ascending: false });

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }

    const list = ((data ?? []) as Routine[]).map((r) => ({
      ...r,
      routine_days: [...(r.routine_days ?? [])].sort((a, b) => a.day_number - b.day_number),
    }));
    this.routines.set(list);
  }

  toggleBuilder(): void {
    this.showBuilder.update((v) => !v);
    this.errorMsg.set(null);
    this.successMsg.set(null);
  }

  addDay(): void {
    this.draftDays.update((days) => [
      ...days,
      { name: `Día ${days.length + 1}`, notes: '', exercises: [] },
    ]);
  }

  removeDay(index: number): void {
    this.draftDays.update((days) => days.filter((_, i) => i !== index));
  }

  addExercise(dayIndex: number): void {
    const firstExId = this.exercises()[0]?.id ?? '';
    this.draftDays.update((days) =>
      days.map((d, i) =>
        i === dayIndex
          ? {
              ...d,
              exercises: [
                ...d.exercises,
                {
                  exercise_id: firstExId,
                  target_sets: 3,
                  target_reps: '10-12',
                  target_weight_kg: null,
                  rest_seconds: 90,
                  notes: '',
                },
              ],
            }
          : d
      )
    );
  }

  removeExercise(dayIndex: number, exIndex: number): void {
    this.draftDays.update((days) =>
      days.map((d, i) =>
        i === dayIndex
          ? { ...d, exercises: d.exercises.filter((_, j) => j !== exIndex) }
          : d
      )
    );
  }

  async saveRoutine(): Promise<void> {
    if (!this.draftTitle.trim()) {
      this.errorMsg.set('Ingresa un título para la rutina.');
      return;
    }

    const days = this.draftDays();
    const hasEmptyEx = days.some((d) => d.exercises.some((e) => !e.exercise_id));
    if (hasEmptyEx) {
      this.errorMsg.set('Selecciona un ejercicio válido en todas las filas agregadas.');
      return;
    }

    this.saving.set(true);
    this.errorMsg.set(null);

    const isTemplate = !this.draftStudentId;
    const { data: createdRoutine, error: rError } = await this.supabase
      .from('routines')
      .insert({
        title: this.draftTitle.trim(),
        goal: this.draftGoal.trim() || null,
        student_id: this.draftStudentId || null,
        trainer_id: this.auth.session()?.user.id ?? null,
        is_template: isTemplate,
        is_active: true,
      })
      .select()
      .single();

    if (rError || !createdRoutine) {
      this.saving.set(false);
      this.errorMsg.set(rError?.message ?? 'Error al crear la rutina.');
      return;
    }

    for (let i = 0; i < days.length; i++) {
      const day = days[i];
      const { data: createdDay, error: dError } = await this.supabase
        .from('routine_days')
        .insert({
          routine_id: createdRoutine.id,
          day_number: i + 1,
          name: day.name.trim() || `Día ${i + 1}`,
          notes: day.notes.trim() || null,
        })
        .select()
        .single();

      if (dError || !createdDay) {
        this.saving.set(false);
        this.errorMsg.set(dError?.message ?? 'Error al crear día de rutina.');
        return;
      }

      if (day.exercises.length > 0) {
        const rows = day.exercises.map((ex, idx) => ({
          routine_day_id: createdDay.id,
          exercise_id: ex.exercise_id,
          order_index: idx + 1,
          target_sets: ex.target_sets || 3,
          target_reps: ex.target_reps || '10-12',
          target_weight_kg: ex.target_weight_kg,
          rest_seconds: ex.rest_seconds || 90,
          notes: ex.notes.trim() || null,
        }));
        const { error: exError } = await this.supabase.from('routine_exercises').insert(rows);
        if (exError) {
          this.saving.set(false);
          this.errorMsg.set(exError.message);
          return;
        }
      }
    }

    if (this.draftStudentId) {
      await this.supabase.from('notifications').insert({
        user_id: this.draftStudentId,
        title: 'Nueva rutina asignada',
        body: `Tu entrenador te asignó la rutina "${this.draftTitle.trim()}".`,
        type: 'routine',
      });
    }

    this.saving.set(false);
    this.draftTitle = '';
    this.draftGoal = '';
    this.draftStudentId = '';
    this.draftDays.set([{ name: 'Día 1 - Entrenamiento', notes: '', exercises: [] }]);
    this.showBuilder.set(false);
    this.successMsg.set('Rutina guardada correctamente.');
    await this.loadRoutines();
  }

  async toggleActive(r: Routine): Promise<void> {
    const next = !r.is_active;
    const { error } = await this.supabase
      .from('routines')
      .update({ is_active: next, updated_at: new Date().toISOString() })
      .eq('id', r.id);

    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.routines.update((list) =>
      list.map((item) => (item.id === r.id ? { ...item, is_active: next } : item))
    );
  }

  openDuplicate(routineId: string): void {
    this.duplicatingId.update((curr) => (curr === routineId ? null : routineId));
    this.duplicateTargetStudentId = '';
  }

  async confirmDuplicate(r: Routine): Promise<void> {
    const targetStudent = this.duplicateTargetStudentId || null;
    this.saving.set(true);

    const { data: newR, error: rErr } = await this.supabase
      .from('routines')
      .insert({
        title: `${r.title} (copia)`,
        goal: r.goal,
        student_id: targetStudent,
        trainer_id: this.auth.session()?.user.id ?? null,
        is_template: !targetStudent,
        is_active: true,
      })
      .select()
      .single();

    if (rErr || !newR) {
      this.saving.set(false);
      this.errorMsg.set(rErr?.message ?? 'Error al duplicar rutina.');
      return;
    }

    for (const day of r.routine_days ?? []) {
      const { data: newDay } = await this.supabase
        .from('routine_days')
        .insert({
          routine_id: newR.id,
          day_number: day.day_number,
          name: day.name,
          notes: day.notes,
        })
        .select()
        .single();

      if (newDay && day.routine_exercises?.length) {
        await this.supabase.from('routine_exercises').insert(
          day.routine_exercises.map((ex) => ({
            routine_day_id: newDay.id,
            exercise_id: ex.exercise_id,
            order_index: ex.order_index,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            target_weight_kg: ex.target_weight_kg,
            rest_seconds: ex.rest_seconds,
            notes: ex.notes,
          }))
        );
      }
    }

    this.saving.set(false);
    this.duplicatingId.set(null);
    this.successMsg.set('Rutina duplicada correctamente.');
    await this.loadRoutines();
  }

  async deleteRoutine(r: Routine): Promise<void> {
    this.confirmDeleteId.set(null);
    const { error } = await this.supabase.from('routines').delete().eq('id', r.id);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.routines.update((list) => list.filter((item) => item.id !== r.id));
  }
}
