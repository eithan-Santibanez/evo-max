import { Component, inject, signal } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { PreferencesService } from './core/services/preferences.service';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  protected readonly title = signal('EVOX Training');
  // Inicializa el tema guardado (o Intermedio por defecto) desde el arranque
  protected readonly preferences = inject(PreferencesService);
}
