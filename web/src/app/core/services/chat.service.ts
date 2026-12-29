import { Injectable, inject } from '@angular/core';
import { RealtimeChannel } from '@supabase/supabase-js';
import { ChatMessage } from '../models/training.model';
import { SupabaseService } from '../supabase/supabase.service';

@Injectable({
  providedIn: 'root',
})
export class ChatService {
  private readonly supabase = inject(SupabaseService).client;

  async getActiveTrainers(): Promise<{ id: string; full_name: string; avatar_url: string | null }[]> {
    const { data } = await this.supabase.rpc('get_active_trainers');
    return (
      (data as { id: string; full_name: string; avatar_url: string | null }[] | null) ?? []
    );
  }

  async getThread(myId: string, peerId: string): Promise<ChatMessage[]> {
    const { data } = await this.supabase
      .from('messages')
      .select('*')
      .or(
        `and(sender_id.eq.${myId},receiver_id.eq.${peerId}),and(sender_id.eq.${peerId},receiver_id.eq.${myId})`
      )
      .order('created_at', { ascending: true });

    await this.supabase
      .from('messages')
      .update({ is_read: true })
      .eq('sender_id', peerId)
      .eq('receiver_id', myId)
      .eq('is_read', false);

    return (data ?? []) as ChatMessage[];
  }

  async sendMessage(params: {
    senderId: string;
    receiverId: string;
    content: string;
    notificationTitle: string;
  }): Promise<ChatMessage | null> {
    const { data, error } = await this.supabase
      .from('messages')
      .insert({
        sender_id: params.senderId,
        receiver_id: params.receiverId,
        content: params.content,
      })
      .select()
      .single();

    if (error || !data) return null;

    await this.supabase.from('notifications').insert({
      user_id: params.receiverId,
      title: params.notificationTitle,
      body: params.content.slice(0, 80),
      type: 'message',
    });

    return data as ChatMessage;
  }

  markRead(messageId: string): void {
    void this.supabase.from('messages').update({ is_read: true }).eq('id', messageId);
  }

  subscribeToIncoming(channelKey: string, onMessage: (msg: ChatMessage) => void): RealtimeChannel {
    return this.supabase
      .channel(channelKey)
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'messages' },
        (payload) => onMessage(payload.new as ChatMessage)
      )
      .subscribe();
  }

  removeChannel(channel: RealtimeChannel | null): void {
    if (channel) {
      this.supabase.removeChannel(channel);
    }
  }
}
