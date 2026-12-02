
import { Injectable } from '@angular/core';
import { supabase } from './supabase';

export interface Veterinarian {
  id: number;
  name: string;
  specialty: string;
  email: string;
  phone: string;
  active: boolean;
  created_at?: string;
}

@Injectable({
  providedIn: 'root'
})
export class VeterinarianService {

  // Consultar veterinarios
  async getVeterinarians(): Promise<Veterinarian[]> {
    const { data, error } = await supabase
      .from('veterinarians')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error al consultar veterinarios:', error);
      throw error;
    }

    return data ?? [];
  }

  // Registrar veterinario
  async addVeterinarian(
    veterinarian: Omit<Veterinarian, 'id' | 'created_at'>
  ): Promise<void> {
    const { error } = await supabase
      .from('veterinarians')
      .insert({
        name: veterinarian.name,
        specialty: veterinarian.specialty,
        email: veterinarian.email,
        phone: veterinarian.phone,
        active: veterinarian.active
      });

    if (error) {
      console.error('Error al registrar veterinario:', error);
      throw error;
    }
  }

  // Actualizar veterinario
  async updateVeterinarian(
    id: number,
    veterinarian: Partial<Omit<Veterinarian, 'id' | 'created_at'>>
  ): Promise<void> {
    const { error } = await supabase
      .from('veterinarians')
      .update(veterinarian)
      .eq('id', id);

    if (error) {
      console.error('Error al actualizar veterinario:', error);
      throw error;
    }
  }

    // Eliminar veterinario
  async deleteVeterinarian(id: number): Promise<void> {
    const { error } = await supabase
      .from('veterinarians')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar veterinario:', error);
      throw error;
    }
  }
}
