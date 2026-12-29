import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { WorkoutLog } from '../models/training.model';
import { SupabaseService } from '../supabase/supabase.service';

export interface WorkoutSetInput {
  exercise_id: string;
  set_number: number;
  reps_done: number;
  weight_kg: number;
}

@Injectable({
  providedIn: 'root',
})
export class WorkoutsService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  async listRecent(studentId: string, limit = 5): Promise<WorkoutLog[]> {
    const { data } = await this.supabase
      .from('workout_logs')
      .select('*, routine_day:routine_days(id, name), workout_set_logs(id)')
      .eq('student_id', studentId)
      .order('performed_at', { ascending: false })
      .limit(limit);

    return (data ?? []) as WorkoutLog[];
  }

  async logSession(params: {
    studentId: string;
    routineDayId: string;
    dayName: string;
    trainerId: string | null;
    durationMinutes: number | null;
    notes: string | null;
    sets: WorkoutSetInput[];
  }): Promise<{ error: string | null }> {
    const { data: logRow, error: logErr } = await this.supabase
      .from('workout_logs')
      .insert({
        student_id: params.studentId,
        routine_day_id: params.routineDayId,
        duration_minutes: params.durationMinutes,
        notes: params.notes,
      })
      .select()
      .single();

    if (logErr || !logRow) {
      return { error: logErr?.message ?? 'Error al guardar el entrenamiento.' };
    }

    if (params.sets.length > 0) {
      const { error: setsErr } = await this.supabase.from('workout_set_logs').insert(
        params.sets.map((s) => ({
          workout_log_id: logRow.id,
          exercise_id: s.exercise_id,
          set_number: s.set_number,
          reps_done: Number(s.reps_done) || 0,
          weight_kg: Number(s.weight_kg) || 0,
        }))
      );
      if (setsErr) {
        return { error: setsErr.message };
      }
    }

    if (params.trainerId) {
      await this.supabase.from('notifications').insert({
        user_id: params.trainerId,
        title: 'Entrenamiento completado',
        body: `${this.auth.profile()?.full_name ?? 'Un alumno'} completó "${params.dayName}".`,
        type: 'workout',
      });
    }

    return { error: null };
  }
}
