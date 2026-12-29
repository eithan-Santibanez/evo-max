import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Session } from '@supabase/supabase-js';
import { SupabaseService } from '../supabase/supabase.service';
import { Profile } from '../models/profile.model';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly router = inject(Router);

  readonly session = signal<Session | null>(null);
  readonly profile = signal<Profile | null>(null);
  readonly loading = signal<boolean>(true);
  readonly recoveryMode = signal<boolean>(false);

  readonly isAuthenticated = computed(() => !!this.session());
  readonly isTrainer = computed(
    () => this.profile()?.role === 'trainer' && this.profile()?.status === 'active'
  );
  readonly isStudent = computed(
    () => this.profile()?.role === 'student' && this.profile()?.status === 'active'
  );

  private readonly readyPromise: Promise<void>;

  constructor() {
    this.readyPromise = this.initialize();

    this.supabase.auth.onAuthStateChange(async (event, session) => {
      this.session.set(session);
      if (event === 'PASSWORD_RECOVERY') {
        this.recoveryMode.set(true);
        await this.router.navigateByUrl('/reset-password');
        return;
      }
      if (session) {
        await this.loadProfile(session.user.id);
      } else {
        this.profile.set(null);
      }
    });
  }

  private async initialize(): Promise<void> {
    try {
      const { data } = await this.supabase.auth.getSession();
      this.session.set(data.session);
      if (data.session) {
        await this.loadProfile(data.session.user.id);
      }
    } finally {
      this.loading.set(false);
    }
  }

  async whenReady(): Promise<void> {
    await this.readyPromise;
  }

  async loadProfile(userId: string): Promise<Profile | null> {
    const { data, error } = await this.supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (error) {
      this.profile.set(null);
      return null;
    }

    const profile = data as Profile;
    this.profile.set(profile);
    return profile;
  }

  async signIn(email: string, password: string): Promise<{ error: string | null }> {
    const { data, error } = await this.supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    if (data.user) {
      await this.loadProfile(data.user.id);
    }
    await this.redirectByRole();
    return { error: null };
  }

  async signUp(
    email: string,
    password: string,
    fullName: string
  ): Promise<{ error: string | null; needsConfirmation: boolean }> {
    const { data, error } = await this.supabase.auth.signUp({
      email,
      password,
      options: {
        emailRedirectTo: `${environment.publicAppUrl}/login`,
        data: {
          full_name: fullName,
          role: 'student',
        },
      },
    });

    if (error) {
      return { error: error.message, needsConfirmation: false };
    }

    if (data.session && data.user) {
      await this.loadProfile(data.user.id);
      await this.redirectByRole();
      return { error: null, needsConfirmation: false };
    }

    return { error: null, needsConfirmation: true };
  }

  async resetPassword(email: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${environment.publicAppUrl}/reset-password`,
    });
    return { error: error ? error.message : null };
  }

  async updatePassword(newPassword: string): Promise<{ error: string | null }> {
    const { error } = await this.supabase.auth.updateUser({
      password: newPassword,
    });
    if (!error) {
      this.recoveryMode.set(false);
    }
    return { error: error ? error.message : null };
  }

  async signOut(): Promise<void> {
    await this.supabase.auth.signOut();
    this.session.set(null);
    this.profile.set(null);
    await this.router.navigateByUrl('/login');
  }

  async redirectByRole(): Promise<void> {
    const prof = this.profile();
    if (!prof) {
      await this.router.navigateByUrl('/login');
      return;
    }

    if (prof.status !== 'active') {
      await this.router.navigateByUrl('/pending');
      return;
    }

    if (prof.role === 'trainer') {
      await this.router.navigateByUrl('/trainer');
    } else {
      await this.router.navigateByUrl('/student');
    }
  }
}
