import { DatePipe } from '@angular/common';
import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { BodyMeasurement } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';

@Component({
  selector: 'app-student-progress',
  standalone: true,
  imports: [ReactiveFormsModule, DatePipe],
  styles: `
    .grid-2 {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
      gap: 0.65rem;
    }
    .chart-wrap {
      width: 100%;
      overflow-x: auto;
    }
    svg.weight-chart {
      width: 100%;
      min-width: 280px;
      height: 170px;
      display: block;
    }
  `,
  template: `
    <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 1rem;">
      <div>
        <h1 style="margin: 0; font-size: 1.35rem;">Peso y medidas</h1>
        <p class="muted" style="margin: 0.2rem 0 0; font-size: 0.85rem;">
          Registra tu evolución periódica.
        </p>
      </div>
      <button class="btn btn-primary" type="button" (click)="showForm.set(!showForm())">
        {{ showForm() ? 'Cerrar' : '+ Registrar' }}
      </button>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }

    @if (showForm()) {
      <div class="card" style="margin-bottom: 1.25rem;">
        <h2 style="margin: 0 0 0.85rem; font-size: 1.05rem;">Nuevo registro</h2>
        <form [formGroup]="form" (ngSubmit)="save()">
          <div class="grid-2">
            <div class="field">
              <label>Fecha</label>
              <input type="date" formControlName="measured_at" />
            </div>
            <div class="field">
              <label>Peso (kg)</label>
              <input type="number" step="0.1" formControlName="weight_kg" placeholder="72.5" />
            </div>
            <div class="field">
              <label>Cintura (cm)</label>
              <input type="number" step="0.1" formControlName="waist_cm" placeholder="80" />
            </div>
            <div class="field">
              <label>Pecho (cm)</label>
              <input type="number" step="0.1" formControlName="chest_cm" placeholder="98" />
            </div>
            <div class="field">
              <label>Brazo (cm)</label>
              <input type="number" step="0.1" formControlName="arm_cm" placeholder="35" />
            </div>
            <div class="field">
              <label>Muslo (cm)</label>
              <input type="number" step="0.1" formControlName="thigh_cm" placeholder="56" />
            </div>
            <div class="field">
              <label>Cadera (cm)</label>
              <input type="number" step="0.1" formControlName="hip_cm" placeholder="95" />
            </div>
          </div>

          <div class="field">
            <label>Notas (opcional)</label>
            <input type="text" formControlName="notes" placeholder="Ej. En ayunas" />
          </div>

          <button class="btn btn-primary btn-full" type="submit" [disabled]="saving()">
            {{ saving() ? 'Guardando...' : 'Guardar medidas' }}
          </button>
        </form>
      </div>
    }

    @if (weightPoints().length >= 2) {
      <div class="card" style="margin-bottom: 1.25rem;">
        <div style="display: flex; justify-content: space-between; align-items: baseline; margin-bottom: 0.5rem;">
          <strong>Evolución del peso (kg)</strong>
          <span class="muted" style="font-size: 0.82rem;">
            Actual: <strong>{{ weightPoints()[weightPoints().length - 1].weight }} kg</strong>
          </span>
        </div>

        <div class="chart-wrap">
          <svg class="weight-chart" viewBox="0 0 360 150" preserveAspectRatio="none">
            <polyline
              fill="none"
              stroke="#22c55e"
              stroke-width="3"
              stroke-linecap="round"
              stroke-linejoin="round"
              [attr.points]="svgPolyline()"
            />
            @for (pt of chartCoords(); track pt.id) {
              <circle [attr.cx]="pt.x" [attr.cy]="pt.y" r="4.5" fill="#22c55e" />
              <text
                [attr.x]="pt.x"
                [attr.y]="pt.y - 9"
                text-anchor="middle"
                fill="#f3f5f8"
                font-size="10"
              >
                {{ pt.weight }}
              </text>
            }
          </svg>
        </div>
      </div>
    }

    @if (loading()) {
      <div class="card muted">Cargando historial...</div>
    } @else if (measurements().length === 0) {
      <div class="card muted">Aún no tienes medidas registradas.</div>
    } @else {
      <div style="display: grid; gap: 0.75rem;">
        @for (m of measurements(); track m.id) {
          <div class="card">
            <div style="display: flex; justify-content: space-between; align-items: center;">
              <strong>{{ m.measured_at | date: 'dd/MM/yyyy' }}</strong>
              <button
                class="btn btn-danger"
                type="button"
                style="padding: 0.3rem 0.65rem; font-size: 0.78rem;"
                (click)="remove(m.id)"
              >
                Eliminar
              </button>
            </div>
            <div style="display: flex; flex-wrap: wrap; gap: 0.6rem; margin-top: 0.5rem; font-size: 0.85rem;">
              @if (m.weight_kg !== null) {
                <span>Peso: <strong>{{ m.weight_kg }} kg</strong></span>
              }
              @if (m.waist_cm !== null) {
                <span class="muted">Cintura: {{ m.waist_cm }} cm</span>
              }
              @if (m.chest_cm !== null) {
                <span class="muted">Pecho: {{ m.chest_cm }} cm</span>
              }
              @if (m.arm_cm !== null) {
                <span class="muted">Brazo: {{ m.arm_cm }} cm</span>
              }
              @if (m.thigh_cm !== null) {
                <span class="muted">Muslo: {{ m.thigh_cm }} cm</span>
              }
              @if (m.hip_cm !== null) {
                <span class="muted">Cadera: {{ m.hip_cm }} cm</span>
              }
            </div>
            @if (m.notes) {
              <div class="muted" style="font-size: 0.8rem; margin-top: 0.35rem;">{{ m.notes }}</div>
            }
          </div>
        }
      </div>
    }
  `,
})
export class StudentProgressComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly measurements = signal<BodyMeasurement[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly errorMsg = signal<string | null>(null);

  readonly form = this.fb.group({
    measured_at: [new Date().toISOString().slice(0, 10)],
    weight_kg: [null as number | null],
    waist_cm: [null as number | null],
    chest_cm: [null as number | null],
    arm_cm: [null as number | null],
    thigh_cm: [null as number | null],
    hip_cm: [null as number | null],
    notes: [''],
  });

  readonly weightPoints = computed(() =>
    [...this.measurements()]
      .filter((m) => m.weight_kg !== null)
      .sort((a, b) => a.measured_at.localeCompare(b.measured_at))
      .map((m) => ({ id: m.id, date: m.measured_at, weight: Number(m.weight_kg) }))
  );

  readonly chartCoords = computed(() => {
    const pts = this.weightPoints();
    if (pts.length < 2) return [];
    const weights = pts.map((p) => p.weight);
    const minW = Math.min(...weights);
    const maxW = Math.max(...weights);
    const span = maxW - minW || 1;

    return pts.map((p, idx) => {
      const x = 24 + (idx / (pts.length - 1)) * 312;
      const y = 125 - ((p.weight - minW) / span) * 90;
      return { ...p, x: Math.round(x), y: Math.round(y) };
    });
  });

  readonly svgPolyline = computed(() =>
    this.chartCoords()
      .map((c) => `${c.x},${c.y}`)
      .join(' ')
  );

  async ngOnInit(): Promise<void> {
    await this.load();
  }

  async load(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) {
      this.loading.set(false);
      return;
    }

    this.loading.set(true);
    const { data, error } = await this.supabase
      .from('body_measurements')
      .select('*')
      .eq('student_id', userId)
      .order('measured_at', { ascending: false });

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.measurements.set((data ?? []) as BodyMeasurement[]);
  }

  async save(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) return;

    const v = this.form.getRawValue();
    if (
      v.weight_kg === null &&
      v.waist_cm === null &&
      v.chest_cm === null &&
      v.arm_cm === null &&
      v.thigh_cm === null &&
      v.hip_cm === null
    ) {
      this.errorMsg.set('Ingresa al menos el peso o una medida corporal.');
      return;
    }

    this.saving.set(true);
    this.errorMsg.set(null);

    const { error } = await this.supabase.from('body_measurements').insert({
      student_id: userId,
      measured_at: v.measured_at || new Date().toISOString().slice(0, 10),
      weight_kg: v.weight_kg,
      waist_cm: v.waist_cm,
      chest_cm: v.chest_cm,
      arm_cm: v.arm_cm,
      thigh_cm: v.thigh_cm,
      hip_cm: v.hip_cm,
      notes: v.notes?.trim() || null,
    });

    this.saving.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }

    this.form.reset({
      measured_at: new Date().toISOString().slice(0, 10),
      weight_kg: null,
      waist_cm: null,
      chest_cm: null,
      arm_cm: null,
      thigh_cm: null,
      hip_cm: null,
      notes: '',
    });
    this.showForm.set(false);
    await this.load();
  }

  async remove(id: string): Promise<void> {
    const { error } = await this.supabase.from('body_measurements').delete().eq('id', id);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.measurements.update((list) => list.filter((m) => m.id !== id));
  }
}
