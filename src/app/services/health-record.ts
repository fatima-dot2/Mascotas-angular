
import { Injectable } from '@angular/core';
import { supabase } from './supabase';

export type PetType = 'perro' | 'gato' | 'otro';

export type HealthEventType =
  | 'Vacuna'
  | 'Desparasitación'
  | 'Consulta veterinaria'
  | 'Medicamento indicado'
  | 'Alergia'
  | 'Otro';

export interface HealthRecord {
  id: number;
  petName: string;
  petType: PetType;
  date: string;
  eventType: HealthEventType;
  veterinarian: string;
  details: string;
  appointmentId?: number;
}

export interface AdminHealthRecord extends HealthRecord {
  userId: string;
}

@Injectable({
  providedIn: 'root'
})
export class HealthRecordService {

  // Consultar los registros del usuario actual.
  async getRecords(): Promise<HealthRecord[]> {
    const { data, error } = await supabase
      .from('health_records')
      .select('*')
      .order('record_date', { ascending: false });

    if (error) {
      console.error('Error al cargar historial médico:', error);
      throw error;
    }

    return (data ?? []).map(row => this.mapRecord(row));
  }

  // Registrar un evento médico asociado al usuario actual.
  async addRecord(
    record: Omit<HealthRecord, 'id'>
  ): Promise<void> {

    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error(
        'Debes iniciar sesión para registrar un evento médico.'
      );
    }

    const { error } = await supabase
      .from('health_records')
      .insert({
        user_id: user.id,
        pet_name: record.petName,
        pet_type: record.petType,
        record_date: record.date,
        event_type: record.eventType,
        veterinarian: record.veterinarian,
        details: record.details,
        appointment_id: record.appointmentId ?? null
      });

    if (error) {
      console.error('Error al guardar historial médico:', error);
      throw error;
    }
  }

  // Consultar todos los historiales desde el panel administrativo.
  async getAdminRecords(): Promise<AdminHealthRecord[]> {
    const { data, error } = await supabase
      .from('health_records')
      .select('*')
      .order('record_date', { ascending: false });

    if (error) {
      console.error('Error al cargar historiales administrativos:', error);
      throw error;
    }

    return (data ?? []).map(row => ({
      ...this.mapRecord(row),
      userId: row.user_id
    }));
  }

  // Comprobar si una cita ya tiene un registro médico.
  async hasRecordForAppointment(
    appointmentId: number
  ): Promise<boolean> {
    const { data, error } = await supabase
      .from('health_records')
      .select('id')
      .eq('appointment_id', appointmentId)
      .limit(1);

    if (error) {
      console.error('Error al comprobar registro de cita:', error);
      throw error;
    }

    return (data ?? []).length > 0;
  }

  // Eliminar un registro.
  async deleteRecord(id: number): Promise<void> {
    const { error } = await supabase
      .from('health_records')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar registro médico:', error);
      throw error;
    }
  }

  private mapRecord(row: any): HealthRecord {
    return {
      id: row.id,
      petName: row.pet_name,
      petType: row.pet_type,
      date: row.record_date,
      eventType: row.event_type,
      veterinarian: row.veterinarian ?? '',
      details: row.details,
      appointmentId: row.appointment_id ?? undefined
    };
  }
}
