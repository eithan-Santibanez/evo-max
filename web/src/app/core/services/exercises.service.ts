import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { Exercise } from '../models/training.model';
import { SupabaseService } from '../supabase/supabase.service';

export interface ExerciseInput {
  name: string;
  muscle_group: string;
  youtube_url: string | null;
  description: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ExercisesService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  async list(): Promise<{ data: Exercise[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('exercises')
      .select('*')
      .order('name', { ascending: true });

    return {
      data: (data ?? []) as Exercise[],
      error: error ? error.message : null,
    };
  }

  async create(input: ExerciseInput): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('exercises').insert({
      ...input,
      created_by: this.auth.session()?.user.id ?? null,
    });
    return { error: error ? error.message : null };
  }

  async update(id: string, input: ExerciseInput): Promise<{ error: string | null }> {
    const { error } = await this.supabase
      .from('exercises')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', id);
    return { error: error ? error.message : null };
  }

  async remove(id: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('exercises').delete().eq('id', id);
    return { error: error ? error.message : null };
  }
}
