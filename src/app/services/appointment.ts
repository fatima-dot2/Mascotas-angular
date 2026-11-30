
import { Injectable } from '@angular/core';
import { supabase } from './supabase';

export type AppointmentPetType = 'perro' | 'gato' | 'otro';
export type AppointmentStatus = 'Pendiente' | 'Completada';

export interface Appointment {
  id: number;
  petName: string;
  petType: AppointmentPetType;
  date: string;
  time: string;
  reason: string;
  veterinarian: string;
  status?: AppointmentStatus;
}

export interface AdminAppointment extends Appointment {
  userId: string;
}

@Injectable({
  providedIn: 'root'
})
export class AppointmentService {

  async getAppointments(): Promise<Appointment[]> {
    const { data, error } = await supabase
      .from('appointments')
      .select('*')
      .order('appointment_date', { ascending: true });

    if (error) {
      console.error('Error al cargar citas:', error);
      throw error;
    }

    return (data ?? []).map(row => ({
      id: row.id,
      petName: row.pet_name,
      petType: row.pet_type,
      date: row.appointment_date,
      time: String(row.appointment_time).slice(0, 5),
      reason: row.reason,
      veterinarian: row.veterinarian,
      status: row.status
    }));
  }

  async addAppointment(
    appointment: Omit<Appointment, 'id'>
  ): Promise<void> {
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser();

    if (userError || !user) {
      throw new Error('Debes iniciar sesión para registrar una cita.');
    }

    const { error } = await supabase
      .from('appointments')
      .insert({
        user_id: user.id,
        pet_name: appointment.petName,
        pet_type: appointment.petType,
        appointment_date: appointment.date,
        appointment_time: appointment.time,
        reason: appointment.reason,
        veterinarian: appointment.veterinarian,
        status: appointment.status ?? 'Pendiente'
      });

    if (error) {
      console.error('Error al registrar cita:', error);
      throw error;
    }
  }

  async markCompleted(id: number): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .update({ status: 'Completada' })
      .eq('id', id);

    if (error) {
      console.error('Error al completar cita:', error);
      throw error;
    }
  }

  async deleteAppointment(id: number): Promise<void> {
    const { error } = await supabase
      .from('appointments')
      .delete()
      .eq('id', id);

    if (error) {
      console.error('Error al eliminar cita:', error);
      throw error;
    }
  }

  async getAdminAppointments(): Promise<AdminAppointment[]> {
  const { data, error } = await supabase
    .from('appointments')
    .select('*')
    .order('appointment_date', { ascending: true });

  if (error) {
    console.error('Error al cargar citas administrativas:', error);
    throw error;
  }

  return (data ?? []).map(row => ({
    id: row.id,
    userId: row.user_id,
    petName: row.pet_name,
    petType: row.pet_type,
    date: row.appointment_date,
    time: String(row.appointment_time).slice(0, 5),
    reason: row.reason,
    veterinarian: row.veterinarian,
    status: row.status
  }));
}

}
