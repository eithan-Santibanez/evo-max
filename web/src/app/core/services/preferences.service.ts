import { Injectable, effect, signal } from '@angular/core';

export type AppTheme = 'dark' | 'intermediate' | 'light';

const THEME_KEY = 'evox_theme';
const NOTIFS_KEY = 'evox_inapp_notifications';

@Injectable({
  providedIn: 'root',
})
export class PreferencesService {
  readonly theme = signal<AppTheme>(this.readStoredTheme());
  readonly inAppNotifications = signal<boolean>(this.readStoredNotifs());

  constructor() {
    this.applyTheme(this.theme());

    effect(() => {
      const current = this.theme();
      this.applyTheme(current);
      try {
        localStorage.setItem(THEME_KEY, current);
      } catch {
        // Ignorar si storage está bloqueado
      }
    });

    effect(() => {
      const enabled = this.inAppNotifications();
      try {
        localStorage.setItem(NOTIFS_KEY, String(enabled));
      } catch {
        // Ignorar si storage está bloqueado
      }
    });
  }

  setTheme(theme: AppTheme): void {
    this.theme.set(theme);
  }

  setInAppNotifications(enabled: boolean): void {
    this.inAppNotifications.set(enabled);
  }

  private applyTheme(theme: AppTheme): void {
    document.documentElement.setAttribute('data-theme', theme);
  }

  private readStoredTheme(): AppTheme {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === 'dark' || saved === 'intermediate' || saved === 'light') {
        return saved;
      }
    } catch {
      // Ignorar
    }
    return 'intermediate';
  }

  private readStoredNotifs(): boolean {
    try {
      const saved = localStorage.getItem(NOTIFS_KEY);
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  }
}
