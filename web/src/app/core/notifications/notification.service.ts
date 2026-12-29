import { Injectable, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { AuthService } from '../auth/auth.service';
import { AppNotification } from '../models/training.model';
import { PreferencesService } from '../services/preferences.service';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationService implements OnDestroy {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);
  private readonly preferences = inject(PreferencesService);

  readonly notifications = signal<AppNotification[]>([]);
  readonly unreadCount = computed(() =>
    this.preferences.inAppNotifications()
      ? this.notifications().filter((n) => !n.is_read).length
      : 0
  );

  private channel: RealtimeChannel | null = null;
  private subscribedUserId: string | null = null;

  constructor() {
    effect(() => {
      const userId = this.auth.session()?.user.id ?? null;
      if (!userId) {
        this.reset();
      }
    });
  }

  async init(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId || this.subscribedUserId === userId) return;

    this.reset();
    this.subscribedUserId = userId;
    await this.load();

    this.channel = this.supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          const item = payload.new as AppNotification;
          this.notifications.update((list) => [item, ...list].slice(0, 30));
        }
      )
      .subscribe();
  }

  async load(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) return;

    const { data } = await this.supabase
      .from('notifications')
      .select('*')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(20);

    this.notifications.set((data ?? []) as AppNotification[]);
  }

  async markAllRead(): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId || this.unreadCount() === 0) return;

    await this.supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', userId)
      .eq('is_read', false);

    this.notifications.update((list) => list.map((n) => ({ ...n, is_read: true })));
  }

  async deleteNotification(id: string): Promise<void> {
    const userId = this.auth.session()?.user.id;
    if (!userId) return;

    const { error } = await this.supabase
      .from('notifications')
      .delete()
      .eq('id', id)
      .eq('user_id', userId);

    if (!error) {
      this.notifications.update((list) => list.filter((n) => n.id !== id));
    }
  }

  reset(): void {
    if (this.channel) {
      this.supabase.removeChannel(this.channel);
      this.channel = null;
    }
    this.subscribedUserId = null;
    this.notifications.set([]);
  }

  ngOnDestroy(): void {
    this.reset();
  }
}
