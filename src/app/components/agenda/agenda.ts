
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import {
  ReminderService,
  VaccineReminder
} from '../../services/reminder';

import {
  Appointment,
  AppointmentService
} from '../../services/appointment';

import {
  HealthEventType,
  HealthRecord,
  HealthRecordService
} from '../../services/health-record';

@Component({
  selector: 'app-agenda',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './agenda.html',
  styleUrl: './agenda.css'
})
export class Agenda {

  appointments: Appointment[] = [];
  healthRecords: HealthRecord[] = [];

  petName = '';
  petType: 'perro' | 'gato' | 'otro' = 'perro';
  date = '';
  time = '';
  reason = '';
  veterinarian = '';

  error = '';
  success = '';

  minDate = this.getToday();

  getToday(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }


  vaccineReminders: VaccineReminder[] = [];

  vaccinePetName = '';
  vaccinePetType: 'perro' | 'gato' | 'otro' = 'perro';
  vaccineName = '';
  vaccineDate = '';
  vaccineVeterinarian = '';
  vaccineNotes = '';

  reminderMessage = '';
  reminderError = '';


  
constructor(
  private appointmentService: AppointmentService,
  private healthRecordService: HealthRecordService,
  private reminderService: ReminderService
) {
  this.loadAppointments();
  this.loadVaccineReminders();
  this.loadHealthRecords();
}

async loadAppointments(): Promise<void> {
  try {
    this.appointments = (await this.appointmentService
      .getAppointments())
      .sort((a, b) => {
        const first = `${a.date}T${a.time}`;
        const second = `${b.date}T${b.time}`;

        return first.localeCompare(second);
      });
  } catch (error) {
    console.error('Error al cargar las citas:', error);
    this.error = 'No se pudieron cargar las citas.';
  }
}

async loadHealthRecords(): Promise<void> {
  try {
    this.healthRecords =
      await this.healthRecordService.getRecords();
  } catch (error) {
    console.error('Error al cargar historiales médicos:', error);
    this.error = 'No se pudieron cargar los historiales médicos.';
  }
}


async addAppointment(): Promise<void> {
  this.error = '';
  this.success = '';

  if (
    !this.petName.trim() ||
    !this.date ||
    !this.time ||
    !this.reason.trim() ||
    !this.veterinarian.trim()
  ) {
    this.error = 'Completa todos los campos.';
    return;
  }

  if (this.date < this.minDate) {
    this.error = 'Selecciona una fecha de hoy en adelante.';
    return;
  }

  const selectedDate = new Date(`${this.date}T${this.time}`);
  const now = new Date();

  if (selectedDate.getTime() < now.getTime()) {
    this.error = 'Selecciona una hora futura.';
    return;
  }

  const duplicate = this.appointments.some(appointment =>
    appointment.date === this.date &&
    appointment.time === this.time &&
    appointment.veterinarian.trim().toLowerCase() ===
      this.veterinarian.trim().toLowerCase()
  );

  if (duplicate) {
    this.error =
      'Ya tienes una cita con ese veterinario en esa fecha y hora.';
    return;
  }

  try {
    await this.appointmentService.addAppointment({
      petName: this.petName.trim(),
      petType: this.petType,
      date: this.date,
      time: this.time,
      reason: this.reason.trim(),
      veterinarian: this.veterinarian.trim(),
      status: 'Pendiente'
    });

    await this.loadAppointments();

    this.petName = '';
    this.petType = 'perro';
    this.date = '';
    this.time = '';
    this.reason = '';
    this.veterinarian = '';

    this.success = '¡La cita se registró correctamente!';
  } catch (error) {
    console.error('Error al registrar cita:', error);
    this.error = 'No se pudo registrar la cita. Inténtalo nuevamente.';
  }
}


  
async deleteAppointment(id: number): Promise<void> {
  const confirmed = confirm(
    '¿Seguro que deseas eliminar esta cita?'
  );

  if (!confirmed) {
    return;
  }

  try {
    await this.appointmentService.deleteAppointment(id);
    await this.loadAppointments();

    this.success = 'La cita se eliminó correctamente.';
    this.error = '';
  } catch (error) {
    console.error('Error al eliminar cita:', error);
    this.error = 'No se pudo eliminar la cita.';
  }
}


  getStatus(appointment: Appointment): string {
    if (appointment.status === 'Completada') {
      return 'Completada';
    }

    const appointmentDate = new Date(
      `${appointment.date}T${appointment.time}`
    );

    return appointmentDate.getTime() < Date.now()
      ? 'Finalizada'
      : 'Pendiente';
  }

  
async markCompleted(appointment: Appointment): Promise<void> {
  this.error = '';
  this.success = '';

  if (appointment.status === 'Completada') {
    this.error = 'Esta cita ya está marcada como completada.';
    return;
  }

  const appointmentDate = new Date(
    `${appointment.date}T${appointment.time}`
  );

  if (appointmentDate.getTime() > Date.now()) {
    this.error =
      'Solo puedes completar una cita cuando ya haya ocurrido.';
    return;
  }

  const confirmed = confirm(
    `¿Confirmas que la cita de ${appointment.petName} ya se realizó?`
  );

  if (!confirmed) {
    return;
  }

  try {
    await this.appointmentService.markCompleted(appointment.id);
    await this.loadAppointments();

    this.success =
      'Cita marcada como completada. Ahora puedes crear su registro de salud.';
  } catch (error) {
    console.error('Error al completar cita:', error);
    this.error = 'No se pudo actualizar la cita.';
  }
}



 hasHealthRecord(appointmentId: number): boolean {
  return this.healthRecords.some(
    record => record.appointmentId === appointmentId
  );
}

  async createHealthRecord(appointment: Appointment): Promise<void> {
    this.error = '';
    this.success = '';

    if (appointment.status !== 'Completada') {
      this.error = 'Primero marca la cita como completada.';
      return;
    }

    if (this.hasHealthRecord(appointment.id)) {
      this.error =
        'Esta cita ya tiene un registro en el historial de salud.';
      return;
    }

    const eventTypes: HealthEventType[] = [
      'Vacuna',
      'Desparasitación',
      'Consulta veterinaria',
      'Medicamento indicado',
      'Alergia',
      'Otro'
    ];

    const choices = eventTypes
      .map((type, index) => `${index + 1}. ${type}`)
      .join('\n');

    const selected = prompt(
      `Selecciona el tipo de registro escribiendo su número:\n\n${choices}`,
      '3'
    );

    if (selected === null) {
      return;
    }

    const index = Number(selected) - 1;

    if (
      !Number.isInteger(index) ||
      index < 0 ||
      index >= eventTypes.length
    ) {
      this.error = 'Selecciona un número válido del 1 al 6.';
      return;
    }

    const details = prompt(
      'Escribe las observaciones reales de la consulta:',
      `Motivo de la cita: ${appointment.reason}`
    );

    if (details === null) {
      return;
    }

    if (!details.trim()) {
      this.error = 'Las observaciones no pueden estar vacías.';
      return;
    }

    try {
  await this.healthRecordService.addRecord({
    petName: appointment.petName,
    petType: appointment.petType,
    date: appointment.date,
    eventType: eventTypes[index],
    veterinarian: appointment.veterinarian,
    details: details.trim(),
    appointmentId: appointment.id
  });

  await this.loadHealthRecords();

  this.success =
    'Registro creado. Ya puedes consultarlo en el Historial de Salud.';

} catch (error) {
  console.error('Error al crear registro médico:', error);
  this.error = 'No se pudo guardar el registro médico.';
}

    this.success =
      'Registro creado. Ya puedes consultarlo en el Historial de Salud.';
  }

  loadVaccineReminders(): void {
    this.vaccineReminders = this.reminderService
      .getReminders()
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  addVaccineReminder(): void {
    this.reminderMessage = '';
    this.reminderError = '';

    if (
      !this.vaccinePetName.trim() ||
      !this.vaccineName.trim() ||
      !this.vaccineDate
    ) {
      this.reminderError =
        'Completa el nombre de la mascota, la vacuna y la fecha.';
      return;
    }

    if (this.vaccineDate < this.getToday()) {
      this.reminderError =
        'La fecha del recordatorio debe ser hoy o posterior.';
      return;
    }

    this.reminderService.addReminder({
      petName: this.vaccinePetName.trim(),
      petType: this.vaccinePetType,
      vaccine: this.vaccineName.trim(),
      date: this.vaccineDate,
      veterinarian: this.vaccineVeterinarian.trim(),
      notes: this.vaccineNotes.trim()
    });

    this.loadVaccineReminders();

    this.vaccinePetName = '';
    this.vaccinePetType = 'perro';
    this.vaccineName = '';
    this.vaccineDate = '';
    this.vaccineVeterinarian = '';
    this.vaccineNotes = '';

    this.reminderMessage =
      'Recordatorio de vacuna guardado correctamente.';
  }

  deleteVaccineReminder(id: number): void {
    const confirmed = confirm(
      '¿Seguro que deseas eliminar este recordatorio de vacuna?'
    );

    if (!confirmed) {
      return;
    }

    this.reminderService.deleteReminder(id);
    this.loadVaccineReminders();

    this.reminderMessage = 'Recordatorio eliminado.';
    this.reminderError = '';
  }

  getReminderStatus(date: string): string {
    const today = this.getToday();

    if (date < today) {
      return 'Vencido';
    }

    if (date === today) {
      return 'Hoy';
    }

    return 'Próximo';
  }

  get petHealthSummaries() {
  const records = this.healthRecords;

    const reminders = this.reminderService.getReminders();

    const pets = new Map<
      string,
      { name: string; type: 'perro' | 'gato' | 'otro' }
    >();

    const addPet = (
      name: string,
      type: 'perro' | 'gato' | 'otro'
    ) => {
      const normalizedName = name.trim().toLowerCase();

      if (!normalizedName) {
        return;
      }

      const key = `${normalizedName}-${type}`;

      if (!pets.has(key)) {
        pets.set(key, { name: name.trim(), type });
      }
    };

    this.appointments.forEach(appointment =>
      addPet(appointment.petName, appointment.petType)
    );

    records.forEach(record =>
      addPet(record.petName, record.petType)
    );

    reminders.forEach(reminder =>
      addPet(reminder.petName, reminder.petType)
    );

    const today = this.getToday();

    return Array.from(pets.values()).map(pet => {
      const appointments = this.appointments.filter(
        appointment =>
          appointment.petName.trim().toLowerCase() ===
            pet.name.toLowerCase() &&
          appointment.petType === pet.type
      );

      const petRecords = records
        .filter(
          record =>
            record.petName.trim().toLowerCase() ===
              pet.name.toLowerCase() &&
            record.petType === pet.type
        )
        .sort((a, b) => b.date.localeCompare(a.date));

      const petReminders = reminders
        .filter(
          reminder =>
            reminder.petName.trim().toLowerCase() ===
              pet.name.toLowerCase() &&
            reminder.petType === pet.type
        )
        .sort((a, b) => a.date.localeCompare(b.date));

      return {
        ...pet,
        appointmentCount: appointments.length,
        completedAppointments: appointments.filter(
          appointment => appointment.status === 'Completada'
        ).length,
        healthRecords: petRecords,
        vaccineReminders: petReminders,
        overdueVaccines: petReminders.filter(
          reminder => reminder.date < today
        ).length,
        upcomingVaccines: petReminders.filter(
          reminder => reminder.date >= today
        ).length
      };
    });
  }

}
