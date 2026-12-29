import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../core/auth/auth.service';
import { Exercise, MUSCLE_GROUPS } from '../../core/models/training.model';
import { SupabaseService } from '../../core/supabase/supabase.service';
import { SafeUrlPipe } from '../../core/utils/safe-url.pipe';
import { getYouTubeEmbedUrl } from '../../core/utils/youtube.util';

@Component({
  selector: 'app-trainer-exercises',
  standalone: true,
  imports: [ReactiveFormsModule, SafeUrlPipe],
  styles: `
    .header-row {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      margin-bottom: 1.25rem;
    }
    .filters {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-bottom: 1.25rem;
    }
    .filters input,
    .filters select {
      padding: 0.6rem 0.85rem;
      border-radius: 8px;
      border: 1px solid var(--border);
      background: var(--surface);
      color: var(--text);
      font-size: 0.9rem;
    }
    .filters input {
      flex: 1;
      min-width: 220px;
    }
    .grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
      gap: 1rem;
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
  `,
  template: `
    <div class="header-row">
      <div>
        <h1 style="margin: 0; font-size: 1.4rem;">Biblioteca de ejercicios</h1>
        <p class="muted" style="margin: 0.25rem 0 0; font-size: 0.9rem;">
          Crea ejercicios con su enlace de YouTube (no listado o público) para usarlos en rutinas.
        </p>
      </div>
      <button class="btn btn-primary" type="button" (click)="openNew()">
        {{ showForm() ? 'Cerrar formulario' : '+ Nuevo ejercicio' }}
      </button>
    </div>

    @if (errorMsg()) {
      <div class="alert alert-error">{{ errorMsg() }}</div>
    }

    @if (showForm()) {
      <div class="card" style="margin-bottom: 1.5rem;">
        <h2 style="margin: 0 0 1rem; font-size: 1.1rem;">
          {{ editingId() ? 'Editar ejercicio' : 'Nuevo ejercicio' }}
        </h2>

        <form [formGroup]="form" (ngSubmit)="save()">
          <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 0.75rem;">
            <div class="field">
              <label for="ex-name">Nombre del ejercicio</label>
              <input id="ex-name" type="text" formControlName="name" placeholder="Ej. Press banca plano" />
            </div>

            <div class="field">
              <label for="ex-group">Grupo muscular</label>
              <select id="ex-group" formControlName="muscle_group">
                @for (g of muscleGroups; track g) {
                  <option [value]="g">{{ g }}</option>
                }
              </select>
            </div>
          </div>

          <div class="field">
            <label for="ex-yt">URL de YouTube (opcional)</label>
            <input
              id="ex-yt"
              type="url"
              formControlName="youtube_url"
              placeholder="https://www.youtube.com/watch?v=... o https://youtu.be/..."
            />
          </div>

          @if (previewEmbedUrl(); as embedUrl) {
            <div style="margin-bottom: 1rem;">
              <div class="muted" style="font-size: 0.8rem; margin-bottom: 0.35rem;">Vista previa del video:</div>
              <div class="video-box" style="max-width: 420px;">
                <iframe [src]="embedUrl | safeUrl" allowfullscreen></iframe>
              </div>
            </div>
          }

          <div class="field">
            <label for="ex-desc">Explicación / técnica (opcional)</label>
            <textarea
              id="ex-desc"
              rows="3"
              formControlName="description"
              placeholder="Indicaciones clave de ejecución, respiración o errores comunes..."
            ></textarea>
          </div>

          <div style="display: flex; gap: 0.75rem;">
            <button class="btn btn-primary" type="submit" [disabled]="saving()">
              {{ saving() ? 'Guardando...' : editingId() ? 'Actualizar' : 'Guardar ejercicio' }}
            </button>
            <button class="btn btn-secondary" type="button" (click)="cancelForm()">Cancelar</button>
          </div>
        </form>
      </div>
    }

    <div class="filters">
      <input
        type="search"
        placeholder="Buscar ejercicio..."
        [value]="searchTerm()"
        (input)="searchTerm.set($any($event.target).value)"
      />
      <select [value]="selectedGroup()" (change)="selectedGroup.set($any($event.target).value)">
        <option value="">Todos los grupos</option>
        @for (g of muscleGroups; track g) {
          <option [value]="g">{{ g }}</option>
        }
      </select>
    </div>

    @if (loading()) {
      <div class="card muted">Cargando biblioteca...</div>
    } @else if (filteredExercises().length === 0) {
      <div class="card muted">
        No hay ejercicios que coincidan. Agrega el primero con "+ Nuevo ejercicio".
      </div>
    } @else {
      <div class="grid">
        @for (ex of filteredExercises(); track ex.id) {
          <div class="card" style="display: flex; flex-direction: column; justify-content: space-between;">
            <div>
              <div style="display: flex; justify-content: space-between; align-items: start; gap: 0.5rem;">
                <h3 style="margin: 0; font-size: 1.05rem;">{{ ex.name }}</h3>
                <span class="badge badge-active">{{ ex.muscle_group }}</span>
              </div>

              @if (ex.description) {
                <p class="muted" style="font-size: 0.85rem; margin: 0.6rem 0 0; line-height: 1.4;">
                  {{ ex.description }}
                </p>
              }

              @if (embedFor(ex.youtube_url); as url) {
                <div class="video-box">
                  <iframe [src]="url | safeUrl" allowfullscreen loading="lazy"></iframe>
                </div>
              } @else if (ex.youtube_url) {
                <p style="margin: 0.65rem 0 0; font-size: 0.82rem;">
                  <a [href]="ex.youtube_url" target="_blank" rel="noopener noreferrer">Ver enlace</a>
                </p>
              } @else {
                <p class="muted" style="margin: 0.65rem 0 0; font-size: 0.8rem;">
                  Sin video de YouTube asignado aún.
                </p>
              }
            </div>

            <div style="display: flex; gap: 0.5rem; margin-top: 1rem;">
              @if (confirmDeleteId() === ex.id) {
                <button class="btn btn-danger" type="button" style="flex: 1;" (click)="remove(ex)">
                  ¿Confirmar eliminar?
                </button>
                <button
                  class="btn btn-secondary"
                  type="button"
                  (click)="confirmDeleteId.set(null)"
                >
                  Cancelar
                </button>
              } @else {
                <button class="btn btn-secondary" type="button" style="flex: 1;" (click)="edit(ex)">
                  Editar
                </button>
                <button class="btn btn-danger" type="button" (click)="confirmDeleteId.set(ex.id)">
                  Eliminar
                </button>
              }
            </div>
          </div>
        }
      </div>
    }
  `,
})
export class TrainerExercisesComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  readonly muscleGroups = MUSCLE_GROUPS;
  readonly exercises = signal<Exercise[]>([]);
  readonly loading = signal(true);
  readonly saving = signal(false);
  readonly showForm = signal(false);
  readonly editingId = signal<string | null>(null);
  readonly confirmDeleteId = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

  readonly searchTerm = signal('');
  readonly selectedGroup = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required, Validators.minLength(2)]],
    muscle_group: ['Pecho', [Validators.required]],
    youtube_url: [''],
    description: [''],
  });

  readonly filteredExercises = computed(() => {
    const term = this.searchTerm().trim().toLowerCase();
    const group = this.selectedGroup();
    return this.exercises().filter((ex) => {
      const matchesGroup = !group || ex.muscle_group === group;
      const matchesTerm =
        !term ||
        ex.name.toLowerCase().includes(term) ||
        (ex.description ?? '').toLowerCase().includes(term);
      return matchesGroup && matchesTerm;
    });
  });

  previewEmbedUrl(): string | null {
    return getYouTubeEmbedUrl(this.form.controls.youtube_url.value);
  }

  embedFor(url: string | null): string | null {
    return getYouTubeEmbedUrl(url);
  }

  async ngOnInit(): Promise<void> {
    await this.loadExercises();
  }

  async loadExercises(): Promise<void> {
    this.loading.set(true);
    this.errorMsg.set(null);
    const { data, error } = await this.supabase
      .from('exercises')
      .select('*')
      .order('name', { ascending: true });

    this.loading.set(false);
    if (error) {
      this.errorMsg.set(error.message);
      return;
    }
    this.exercises.set((data ?? []) as Exercise[]);
  }

  openNew(): void {
    if (this.showForm()) {
      this.cancelForm();
      return;
    }
    this.editingId.set(null);
    this.form.reset({
      name: '',
      muscle_group: 'Pecho',
      youtube_url: '',
      description: '',
    });
    this.showForm.set(true);
  }

  edit(ex: Exercise): void {
    this.editingId.set(ex.id);
    this.form.reset({
      name: ex.name,
      muscle_group: ex.muscle_group,
      youtube_url: ex.youtube_url ?? '',
      description: ex.description ?? '',
    });
    this.showForm.set(true);
  }

  cancelForm(): void {
    this.showForm.set(false);
    this.editingId.set(null);
  }

  async save(): Promise<void> {
    if (this.form.invalid) {
      this.errorMsg.set('Ingresa al menos el nombre del ejercicio y su grupo muscular.');
      return;
    }

    this.saving.set(true);
    this.errorMsg.set(null);
    const raw = this.form.getRawValue();
    const payload = {
      name: raw.name.trim(),
      muscle_group: raw.muscle_group,
      youtube_url: raw.youtube_url.trim() || null,
      description: raw.description.trim() || null,
      updated_at: new Date().toISOString(),
    };

    const id = this.editingId();
    if (id) {
      const { error } = await this.supabase.from('exercises').update(payload).eq('id', id);
      this.saving.set(false);
      if (error) {
        this.errorMsg.set(error.message);
        return;
      }
    } else {
      const { error } = await this.supabase.from('exercises').insert({
        ...payload,
        created_by: this.auth.session()?.user.id ?? null,
      });
      this.saving.set(false);
      if (error) {
        this.errorMsg.set(error.message);
        return;
      }
    }

    this.cancelForm();
    await this.loadExercises();
  }

  async remove(ex: Exercise): Promise<void> {
    this.confirmDeleteId.set(null);
    const { error } = await this.supabase.from('exercises').delete().eq('id', ex.id);
    if (error) {
      this.errorMsg.set(
        'No se puede eliminar si ya está asignado a una rutina. Quítalo de las rutinas primero.'
      );
      return;
    }
    this.exercises.update((list) => list.filter((item) => item.id !== ex.id));
  }
}
