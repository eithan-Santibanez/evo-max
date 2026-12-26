export const MUSCLE_GROUPS = [
  'Pecho',
  'Espalda',
  'Piernas',
  'Hombros',
  'Brazos',
  'Core',
  'Full Body',
  'Cardio',
] as const;

export interface Exercise {
  id: string;
  name: string;
  muscle_group: string;
  description: string | null;
  youtube_url: string | null;
  created_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface RoutineExercise {
  id: string;
  routine_day_id: string;
  exercise_id: string;
  order_index: number;
  target_sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  rest_seconds: number | null;
  notes: string | null;
  exercise?: Exercise;
}

export interface RoutineDay {
  id: string;
  routine_id: string;
  day_number: number;
  name: string;
  notes: string | null;
  routine_exercises?: RoutineExercise[];
}

export interface Routine {
  id: string;
  student_id: string | null;
  trainer_id: string | null;
  title: string;
  goal: string | null;
  is_template: boolean;
  is_active: boolean;
  start_date: string | null;
  end_date: string | null;
  created_at: string;
  updated_at: string;
  routine_days?: RoutineDay[];
  student?: { id: string; full_name: string; email: string } | null;
}

export interface WorkoutSetLog {
  id?: string;
  workout_log_id?: string;
  exercise_id: string;
  set_number: number;
  reps_done: number;
  weight_kg: number;
  rpe?: number | null;
  exercise?: Exercise;
}

export interface WorkoutLog {
  id: string;
  student_id: string;
  routine_day_id: string | null;
  performed_at: string;
  duration_minutes: number | null;
  notes: string | null;
  workout_set_logs?: WorkoutSetLog[];
  routine_day?: { id: string; name: string } | null;
}

export interface BodyMeasurement {
  id: string;
  student_id: string;
  measured_at: string;
  weight_kg: number | null;
  waist_cm: number | null;
  chest_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  hip_cm: number | null;
  notes: string | null;
  created_at: string;
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  receiver_id: string;
  content: string;
  is_read: boolean;
  created_at: string;
}

export interface AppNotification {
  id: string;
  user_id: string;
  title: string;
  body: string | null;
  type: 'routine' | 'message' | 'workout' | 'system';
  is_read: boolean;
  created_at: string;
}
