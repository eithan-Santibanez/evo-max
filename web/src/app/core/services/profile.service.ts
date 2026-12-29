import { Injectable, inject } from '@angular/core';
import { AuthService } from '../auth/auth.service';
import { SupabaseService } from '../supabase/supabase.service';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const MIN_DIM = 200;
const MAX_DIM = 1024;

export interface ProfileUpdateInput {
  full_name: string;
  phone: string | null;
  birth_date: string | null;
}

@Injectable({
  providedIn: 'root',
})
export class ProfileService {
  private readonly supabase = inject(SupabaseService).client;
  private readonly auth = inject(AuthService);

  async updatePersonalData(
    userId: string,
    input: ProfileUpdateInput
  ): Promise<{ error: string | null }> {
    const { error } = await this.supabase
      .from('profiles')
      .update({
        full_name: input.full_name,
        phone: input.phone,
        birth_date: input.birth_date,
        updated_at: new Date().toISOString(),
      })
      .eq('id', userId);

    if (error) {
      return { error: error.message };
    }
    await this.auth.loadProfile(userId);
    return { error: null };
  }

  async uploadAvatar(userId: string, file: File): Promise<{ error: string | null }> {
    if (!ALLOWED_TYPES.includes(file.type)) {
      return { error: 'Formato no permitido. Usa JPG, JPEG, PNG o WebP.' };
    }
    if (file.size > MAX_BYTES) {
      return { error: 'La imagen supera el máximo permitido de 5 MB.' };
    }

    const dimCheck = await this.validateDimensions(file);
    if (dimCheck) {
      return { error: dimCheck };
    }

    const ext = file.type === 'image/png' ? 'png' : file.type === 'image/webp' ? 'webp' : 'jpg';
    const filePath = `${userId}/avatar.${ext}`;

    const { error: uploadErr } = await this.supabase.storage
      .from('avatars')
      .upload(filePath, file, { upsert: true, contentType: file.type });

    if (uploadErr) {
      return { error: uploadErr.message };
    }

    const { data: urlData } = this.supabase.storage.from('avatars').getPublicUrl(filePath);
    const avatarUrl = `${urlData.publicUrl}?t=${Date.now()}`;

    const { error: dbErr } = await this.supabase
      .from('profiles')
      .update({ avatar_url: avatarUrl, updated_at: new Date().toISOString() })
      .eq('id', userId);

    if (dbErr) {
      return { error: dbErr.message };
    }

    await this.auth.loadProfile(userId);
    return { error: null };
  }

  async removeAvatar(userId: string): Promise<{ error: string | null }> {
    const { data: files } = await this.supabase.storage.from('avatars').list(userId);
    if (files?.length) {
      const paths = files.map((f) => `${userId}/${f.name}`);
      await this.supabase.storage.from('avatars').remove(paths);
    }

    const { error } = await this.supabase
      .from('profiles')
      .update({ avatar_url: null, updated_at: new Date().toISOString() })
      .eq('id', userId);

    if (error) {
      return { error: error.message };
    }

    await this.auth.loadProfile(userId);
    return { error: null };
  }

  async deleteMyAccount(): Promise<{ error: string | null }> {
    const { error } = await this.supabase.rpc('delete_my_account');
    return { error: error ? error.message : null };
  }

  private validateDimensions(file: File): Promise<string | null> {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (img.width < MIN_DIM || img.height < MIN_DIM) {
          resolve(`La imagen debe medir al menos ${MIN_DIM} × ${MIN_DIM} px.`);
          return;
        }
        if (img.width > MAX_DIM || img.height > MAX_DIM) {
          resolve(`La imagen no debe superar ${MAX_DIM} × ${MAX_DIM} px (ideal 512 × 512 px).`);
          return;
        }
        resolve(null);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        resolve('No se pudo leer la imagen seleccionada.');
      };
      img.src = url;
    });
  }
}
