import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Routine, RoutineDay, WorkoutLog } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { SafeUrlPipe } from '../../core/utils/safe-url.pipe';
import { getYouTubeEmbedUrl } from '../../core/utils/youtube.util';

interface SetDraft {
  exercise_id: string;
  exercise_name: string;
  set_number: number;
  reps_done: number;
  weight_kg: number;
}

@Component({
  selector: 'app-student-routine',
  standalone: true,
  imports: [FormsModule, DatePipe, SafeUrlPipe],
  styles: `
    .day-tabs {
      display: flex;
      gap: 0.5rem;
      overflow-x: auto;
      padding-bottom: 0.5rem;
      margin-bottom: 1rem;
    }
    .day-tab {
      padding: 0.55rem 0.95rem;
      border-radius: 999px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text-muted);
      font-weight: 600;
      font-size: 0.85rem;
      cursor: pointer;
      white-space: nowrap;
    }
    .day-tab.active {
      background: var(--primary);
      color: #05220f;
      border-color: var(--primary);
    }
    .video-box {
      position: relative;
      width: 100%;
      padding-top: 56.25%;
      border-radius: 8px;
      overflow: hidden;
      background: #000;
      margin-top: 0.75rem;
    }
    .video-box iframe {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      border: 0;
    }
    .meta-pills {
      display: flex;
      flex-wrap: wrap;
      gap: 0.45rem;
      margin-top: 0.6rem;
    }
    .pill {
      background: var(--surface-2);
      border: 1px solid var(--border);
      border-radius: 6px;
      padding: 0.28rem 0.6rem;
      font-size: 0.8rem;
    }
    .set-row {
      display: grid;
      grid-template-columns: 70px 1fr 1fr;
      gap: 0.5rem;
      align-items: center;
      margin-top: 0.5rem;
    }
    .set-row input {
      width: 100%;
      padding: 0.48rem 0.65rem;
      border-radius: 6px;
      border: 1px solid var(--border);
      background: var(--surface-2);
      color: var(--text);
      font-size: 0.88rem;
    }
  `,
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 0.5rem;">
      <h1 style="margin: 0; font-size: 1.35rem;">Mi rutina</h1>
      @if (selectedDay() && selectedDay()!.routine_exercises?.length) {
        <button
          class="btn"
          [class.btn-primary]="!loggingMode()"
          [class.btn-secondary]="loggingMode()"
          type="button"
          (click)="toggleLoggingMode()"
        >
          {{ loggingMode() ? 'Cancelar registro' : 'Registrar entrenamiento' }}
        </button>
      }
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }
    @if (successMsg()) {
      <div class="alert alert-success">{{ successMsg() }}</div>
    }

    @if (loading()) {
      <div class="card muted">Cargando tu rutina...</div>
    } @else if (!activeRoutine()) {
      <div class="card muted">
        Aún no tienes una rutina activa asignada. Cuando tu entrenador te asigne una, aparecerá
        aquí.
      </div>
    } @else {
      <div style="margin-bottom: 1rem;">
        <div style="font-weight: 700; font-size: 1.05rem;">{{ activeRoutine()!.title }}</div>
        @if (activeRoutine()!.goal) {
          <div class="muted" style="font-size: 0.85rem;">Objetivo: {{ activeRoutine()!.goal }}</div>
        }
      </div>

      @if (days().length > 0) {
        <div class="day-tabs">
          @for (d of days(); track d.id; let i = $index) {
            <button
              type="button"
              class="day-tab"
              [class.active]="selectedDayIndex() === i"
              (click)="selectDay(i)"
            >
              {{ d.name }}
            </button>
          }
        </div>

        @if (selectedDay(); as day) {
          @if (!day.routine_exercises?.length) {
            <div class="card muted">Este día aún no tiene ejercicios asignados.</div>
          } @else if (loggingMode()) {
            <div class="card" style="margin-bottom: 1.25rem;">
              <h2 style="margin: 0 0 0.75rem; font-size: 1.05rem;">
                Registrando: {{ day.name }}
              </h2>

              @for (ex of day.routine_exercises; track ex.id) {
                <div style="border-top: 1px solid var(--border); padding: 0.85rem 0;">
                  <div style="font-weight: 600;">{{ ex.exercise?.name ?? 'Ejercicio' }}</div>
                  <div class="set-row muted" style="font-size: 0.78rem; margin-top: 0.35rem;">
                    <span>Serie</span>
                    <span>Reps realizadas</span>
                    <span>Carga (kg)</span>
                  </div>
                  @for (s of setsByExercise[ex.exercise_id]; track s.set_number) {
                    <div class="set-row">
                      <span class="muted" style="font-size: 0.85rem;">#{{ s.set_number }}</span>
                      <input type="number" min="0" [(ngModel)]="s.reps_done" />
                      <input type="number" min="0" step="0.5" [(ngModel)]="s.weight_kg" />
                    </div>
                  }
                </div>
              }

              <div class="field" style="margin-top: 0.75rem;">
                <label>Duración aproximada (minutos)</label>
                <input type="number" min="1" [(ngModel)]="sessionDuration" placeholder="Ej. 50" />
              </div>

              <div class="field">
                <label>Notas de la sesión (opcional)</label>
                <textarea
                  rows="2"
                  [(ngModel)]="sessionNotes"
                  placeholder="¿Cómo te sentiste hoy?"
                ></textarea>
              </div>

              <button
                class="btn btn-primary btn-full"
                type="button"
                [disabled]="savingWorkout()"
                (click)="saveWorkout()"
              >
                {{ savingWorkout() ? 'Guardando...' : 'Finalizar y guardar entrenamiento' }}
              </button>
            </div>
          } @else {
            <div style="display: grid; gap: 0.85rem;">
              @for (item of day.routine_exercises; track item.id) {
                <div class="card">
                  <div style="display: flex; justify-content: space-between; align-items: start; gap: 0.5rem;">
                    <div>
                      <div style="font-weight: 700; font-size: 1.02rem;">
                        {{ item.exercise?.name ?? 'Ejercicio' }}
                      </div>
                      @if (item.exercise?.muscle_group) {
                        <span class="muted" style="font-size: 0.8rem;">
                          {{ item.exercise!.muscle_group }}
                        </span>
                      }
                    </div>

                    @if (item.exercise?.youtube_url || item.exercise?.description) {
                      <button
                        class="btn btn-secondary"
                        type="button"
                        style="padding: 0.4rem 0.7rem; font-size: 0.8rem;"
                        (click)="toggleDetails(item.id)"
                      >
                        {{ expandedId() === item.id ? 'Ocultar video' : 'Ver video / técnica' }}
                      </button>
                    }
                  </div>

                  <div class="meta-pills">
                    <span class="pill">{{ item.target_sets }} series × {{ item.target_reps }}</span>
                    @if (item.target_weight_kg !== null) {
                      <span class="pill">Carga: {{ item.target_weight_kg }} kg</span>
                    }
                    @if (item.rest_seconds) {
                      <span class="pill">Descanso: {{ item.rest_seconds }}s</span>
                    }
                  </div>

                  @if (item.notes) {
                    <p class="muted" style="margin: 0.6rem 0 0; font-size: 0.85rem;">
                      Nota: {{ item.notes }}
                    </p>
                  }

                  @if (expandedId() === item.id) {
                    <div style="margin-top: 0.75rem; border-top: 1px solid var(--border); padding-top: 0.75rem;">
                      @if (item.exercise?.description) {
                        <p class="muted" style="margin: 0 0 0.5rem; font-size: 0.86rem; line-height: 1.45;">
                          {{ item.exercise!.description }}
                        </p>
                      }
                      @if (embedFor(item.exercise?.youtube_url); as embedUrl) {
                        <div class="video-box">
                          <iframe [src]="embedUrl | safeUrl" allowfullscreen loading="lazy"></iframe>
                        </div>
                      } @else if (item.exercise?.youtube_url) {
                        <a
                          [href]="item.exercise!.youtube_url"
                          target="_blank"
                          rel="noopener noreferrer"
                          style="font-size: 0.85rem;"
                        >
                          Abrir video en YouTube
                        </a>
                      }
                    </div>
                  }
                </div>
              }
            </div>
          }
        }
      }
    }

    @if (recentLogs().length > 0) {
      <h2 style="margin: 1.75rem 0 0.75rem; font-size: 1.1rem;">Últimos entrenamientos</h2>
      <div style="display: grid; gap: 0.6rem;">
        @for (log of recentLogs(); track log.id) {
          <div class="card" style="padding: 0.9rem 1.1rem;">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <strong>{{ log.routine_day?.name ?? 'Sesión libre' }}</strong>
              <span class="muted" style="font-size: 0.8rem;">
                {{ log.performed_at | date: 'dd/MM/yyyy HH:mm' }}
              </span>
            </div>
            <div class="muted" style="font-size: 0.82rem; margin-top: 0.25rem;">
              {{ log.workout_set_logs?.length ?? 0 }} series registradas
              @if (log.duration_minutes) {
                · {{ log.duration_minutes }} min
              }
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class StudentRoutineComponent implements OnInit {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly activeRoutine = signal<Routine | null>(null);
  readonly recentLogs = signal<WorkoutLog[]>([]);
  readonly selectedDayIndex = signal(0);
  readonly expandedId = signal<string | null>(null);
  readonly loading = signal(true);
  readonly loggingMode = signal(false);
  readonly savingWorkout = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

  draftSets: SetDraft[] = [];
  setsByExercise: Record<string, SetDraft[]> = {};
  sessionDuration: number | null = 45;
  sessionNotes = '';

  readonly days = computed<RoutineDay[]>(() => {
    const routine = this.activeRoutine();
    if (!routine?.routine_days) return [];
    return [...routine.routine_days]
      .sort((a, b) => a.day_number - b.day_number)
      .map((d) => ({
        ...d,
        routine_exercises: [...(d.routine_exercises ?? [])].sort(
          (a, b) => a.order_index - b.order_index
        ),
      }));
  });

  readonly selectedDay = computed(() => this.days()[this.selectedDayIndex()] ?? null);

  embedFor(url: string | null | undefined): string | null {
    return getYouTubeEmbedUrl(url);
  }

  toggleDetails(id: string): void {
    this.expandedId.update((curr) => (curr === id ? null : id));
  }

  selectDay(index: number): void {
    this.selectedDayIndex.set(index);
    this.loggingMode.set(false);
  }

  toggleLoggingMode(): void {
    if (this.loggingMode()) {
      this.loggingMode.set(false);
      return;
    }
    const day = this.selectedDay();
    if (!day?.routine_exercises?.length) return;

    const sets: SetDraft[] = [];
    const grouped: Record<string, SetDraft[]> = {};
    for (const item of day.routine_exercises) {
      const parsedReps = parseInt(item.target_reps, 10);
      const defaultReps = Number.isNaN(parsedReps) ? 10 : parsedReps;
      const defaultWeight = item.target_weight_kg ?? 0;

      grouped[item.exercise_id] = [];
      for (let s = 1; s <= item.target_sets; s++) {
        const draft: SetDraft = {
          exercise_id: item.exercise_id,
          exercise_name: item.exercise?.name ?? 'Ejercicio',
          set_number: s,
          reps_done: defaultReps,
          weight_kg: defaultWeight,
        };
        sets.push(draft);
        grouped[item.exercise_id].push(draft);
      }
    }
    this.draftSets = sets;
    this.setsByExercise = grouped;
    this.sessionNotes = '';
    this.successMsg.set(null);
    this.errorMsg.set(null);
    this.loggingMode.set(true);
  }

  async saveWorkout(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    const day = this.selectedDay();
    const routine = this.activeRoutine();
    if (!userId || !day) return;

    this.savingWorkout.set(true);
    this.errorMsg.set(null);

    const { data: logRow, error: logErr } = await this.supabase
      .from('workout_logs')
      .insert({
        student_id: userId,
        routine_day_id: day.id,
        duration_minutes: this.sessionDuration,
        notes: this.sessionNotes.trim() || null,
      })
      .select()
      .single();

    if (logErr || !logRow) {
      this.savingWorkout.set(false);
      this.errorMsg.set(logErr?.message ?? 'Error al guardar el entrenamiento.');
      return;
    }

    if (this.draftSets.length > 0) {
      const { error: setsErr } = await this.supabase.from('workout_set_logs').insert(
        this.draftSets.map((s) => ({
          workout_log_id: logRow.id,
          exercise_id: s.exercise_id,
          set_number: s.set_number,
          reps_done: Number(s.reps_done) || 0,
          weight_kg: Number(s.weight_kg) || 0,
        }))
      );

      if (setsErr) {
        this.savingWorkout.set(false);
        this.errorMsg.set(setsErr.message);
        return;
      }
    }

    if (routine?.trainer_id) {
      await this.supabase.from('notifications').insert({
        user_id: routine.trainer_id,
        title: 'Entrenamiento completado',
        body: `${this.auth.profile()?.full_name ?? 'Un alumno'} completó "${day.name}".`,
        type: 'workout',
      });
    }

    this.savingWorkout.set(false);
    this.loggingMode.set(false);
    this.successMsg.set('¡Entrenamiento guardado! Excelente trabajo.');
    await this.loadRecentLogs(userId);
  }

  async ngOnInit(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }

    const [{ data, error }] = await Promise.all([
      this.supabase
        .from('routines')
        .select(
          `
          *,
          routine_days(
            *,
            routine_exercises(
              *,
              exercise:exercises(*)
            )
          )
        `
        )
        .eq('student_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1),
      this.loadRecentLogs(userId),
    ]);

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.activeRoutine.set((data?.[0] as Routine) ?? null);
  }

  private async loadRecentLogs(userId: string): Promise<void> {
    const { data } = await this.supabase
      .from('workout_logs')
      .select('*, routine_day:routine_days(id, name), workout_set_logs(id)')
      .eq('student_id', userId)
      .order('performed_at', { ascending: false })
      .limit(5);

    this.recentLogs.set((data ?? []) as WorkoutLog[]);
  }
}
