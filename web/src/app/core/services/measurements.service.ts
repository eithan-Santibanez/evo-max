import { Injectable, inject } from '@angular/core';
import { BodyMeasurement } from '../models/training.model';
import { SupabaseService } from '../supabase/supabase.service';

export interface MeasurementInput {
  student_id: string;
  measured_at: string;
  weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  hip_cm: number | null;
  notes: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class MeasurementsService {
  private readonly supabase = inject(SupabaseService).client;

  async listByStudent(
    studentId: string,
    limit = 50
  ): Promise<{ data: BodyMeasurement[]; error: string | null }> {
    const { data, error } = await this.supabase
      .from('body_measurements')
      .select('*')
      .eq('student_id', studentId)
      .order('measured_at', { ascending: false })
      .limit(limit);

    return {
      data: (data ?? []) as BodyMeasurement[],
      error: error ? error.message : null,
    };
  }

  async create(input: MeasurementInput): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('body_measurements').insert(input);
    return { error: error ? error.message : null };
  }

  async remove(id: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.from('body_measurements').delete().eq('id', id);
    return { error: error ? error.message : null };
  }
}
