import { Injectable, inject } from '@angular/core';
import { Profile, UserStatus } from '../models/profile.model';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({
  providedIn: 'root',
})
export class StudentsService {
  private readonly supabase = inject(SupabaseService).client;

  async list(): Promise<{ data: Profile[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('role', 'student')
      .order('created_at', { ascending: false });

    return {
      data: (data ?? []) as Profile[],
      error: error ? error.message : null,
    };
  }

  async updateStatus(studentId: string, status: UserStatus): Promise<{ error: string | null }> {
    const { error } = await this.supabase
      .from('profiles')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', studentId);
    return { error: error ? error.message : null };
  }
}
