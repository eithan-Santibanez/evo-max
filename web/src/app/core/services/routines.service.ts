import { Injectable, inject } from '@angular/core';
import { Routine } from '../models/training.model';
import { SupabaseService } from '../supabase/supabase.service';

export interface RoutineDayPayload {
  name: string;
  notes?: string;
  exercises: {
    exercise_id: string;
    target_sets: number;
    target_reps: string;
    target_weight_kg: number | null;
    rest_seconds: number;
    notes?: string;
  }[];
}

@Injectable({
  providedIn: 'root',
})
export class RoutinesService {
  private readonly supabase = inject(SupabaseService).client;

  async listAll(): Promise<{ data: Routine[]; error: string | null }> {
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

    const list = ((data ?? []) as Routine[]).map((r) => ({
      ...r,
      routine_days: [...(r.routine_days ?? [])].sort((a, b) => a.day_number - b.day_number),
    }));

    return {
      data: list,
      error: error ? error.message : null,
    };
  }

  async getActiveForStudent(
    studentId: string
  ): Promise<{ data: Routine | null; error: string | null }> {
    const { data, error } = await this.supabase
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
      .eq('student_id', studentId)
      .eq('is_active', true)
      .order('created_at', { ascending: false })
      .limit(1);

    return {
      data: (data?.[0] as Routine) ?? null,
      error: error ? error.message : null,
    };
  }

  async createWithDays(
    title: string,
    goal: string | null,
    studentId: string | null,
    days: RoutineDayPayload[]
  ): Promise<{ error: string | null }> {
    const { error } = await this.supabase.rpc('create_routine_with_days', {
      p_title: title,
      p_goal: goal,
      p_student_id: studentId,
      p_days: days,
    });
    return { error: error ? error.message : null };
  }

  async toggleActive(id: string, isActive: boolean): Promise<{ error: string | null }> {
    const { error } = await this.supabase
      .from('routines')
      .update({ is_active: isActive, updated_at: new Date().toISOString() })
      .eq('id', id);
    return { error: error ? error.message : null };
  }

  async remove(id: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('routines').delete().eq('id', id);
    return { error: error ? error.message : null };
  }
}
