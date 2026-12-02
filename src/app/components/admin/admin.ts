import { Component, OnInit, ChangeDetectorRef, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { AppointmentService, AdminAppointment } from '../../services/appointment';
import { PetFirestoreService, PetFirestore } from '../../services/pet-firebase';
import { HealthRecordService, AdminHealthRecord } from '../../services/health-record';
import {VeterinarianService, Veterinarian} from '../../services/veterinaria';
import {Chart, DoughnutController, ArcElement, Tooltip, Legend } from 'chart.js';

Chart.register(
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
);

interface AdminUser {
  id: string;
  email: string;
  role: 'admin' | 'cliente';
  created_at: string;
  is_active: boolean;
}

interface ActivityLog {
  id: number;
  actor_id: string | null;
  target_user_id: string | null;
  action: string;
  description: string;
  created_at: string;
}

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="container py-5">
      <div class="card shadow border-0 rounded-4">
        <div class="card-body p-4">

          <div id="inicio"></div>

          <h2 class="fw-bold text-primary">
            <i class="bi bi-shield-lock-fill"></i>
            Panel de administración
          </h2>

          <p class="text-muted">
            Bienvenido al área administrativa de PetCare.
          </p>

          <hr>

          <!-- Usuarios registrados -->
          <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h4 class="fw-bold">Usuarios registrados</h4>

            <button
              class="btn btn-outline-primary"
              (click)="cargarUsuarios()"
              [disabled]="loading">

              <i class="bi bi-arrow-clockwise"></i>
              Actualizar

            </button>
          </div>

          <!-- Estadísticas -->
          <div class="row g-3 mb-4">

            <div class="col-md-3">
              <div class="card bg-primary text-white border-0 h-100">
                <div class="card-body">
                  <h6>Total de usuarios</h6>
                  <h3 class="fw-bold">{{ usuarios.length }}</h3>
                  <i class="bi bi-people-fill fs-3"></i>
                </div>
              </div>
            </div>

            <div class="col-md-3">
              <div class="card bg-success text-white border-0 h-100">
                <div class="card-body">
                  <h6>Clientes registrados</h6>
                  <h3 class="fw-bold">{{ contarClientes() }}</h3>
                  <i class="bi bi-person-fill fs-3"></i>
                </div>
              </div>
            </div>

            <div class="col-md-3">
              <div class="card bg-dark text-white border-0 h-100">
                <div class="card-body">
                  <h6>Administradores</h6>
                  <h3 class="fw-bold">{{ contarAdministradores() }}</h3>
                  <i class="bi bi-shield-lock-fill fs-3"></i>
                </div>
              </div>
            </div>

            <div class="col-md-3">
              <div class="card bg-info text-white border-0 h-100">
                <div class="card-body">
                  <h6>Nuevos esta semana</h6>
                  <h3 class="fw-bold">{{ contarUltimos7Dias() }}</h3>
                  <i class="bi bi-person-plus-fill fs-3"></i>
                </div>
              </div>
            </div>

          </div>

          <!-- Gráfica de usuarios -->
          <div class="card border-0 shadow-sm rounded-4 mb-4">
            <div class="card-body p-4">

              <h4 class="fw-bold mb-3">
                <i class="bi bi-pie-chart-fill text-primary me-2"></i>
                Distribución de usuarios
              </h4>

              <div style="max-width: 350px; margin: auto;">
                <canvas #graficaUsuarios></canvas>
              </div>

              <p class="text-muted text-center mt-3 mb-0">
                Comparación entre clientes y administradores registrados.
              </p>

            </div>
          </div>

          <!-- Historial de actividad -->
          <div class="card border-0 shadow-sm rounded-4 mb-4">
            <div class="card-body p-4">

              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                <h4 class="fw-bold mb-0">
                  <i class="bi bi-clock-history text-primary me-2"></i>
                  Historial de actividad
                </h4>

                <button
                  class="btn btn-outline-primary btn-sm"
                  (click)="cargarActividad()"
                  [disabled]="cargandoActividad">

                  <i class="bi bi-arrow-clockwise"></i>
                  Actualizar historial

                </button>

              </div>

              <div *ngIf="cargandoActividad" class="text-center py-3">
                <div class="spinner-border text-primary"></div>
                <p class="mt-2">Cargando actividades...</p>
              </div>

              <div *ngIf="errorActividad" class="alert alert-danger">
                {{ errorActividad }}
              </div>

              <div
                *ngIf="!cargandoActividad && !errorActividad && actividades.length === 0"
                class="alert alert-info">

                Todavía no hay actividades registradas.

              </div>

              <div
                class="table-responsive"
                *ngIf="!cargandoActividad && !errorActividad && actividades.length > 0">

                <table class="table table-hover align-middle">

                  <thead class="table-light">
                    <tr>
                      <th>Actividad</th>
                      <th>Descripción</th>
                      <th>Fecha y hora</th>
                    </tr>
                  </thead>

                  <tbody>
                    <tr *ngFor="let actividad of actividades">

                      <td>
                        <span class="badge bg-primary">
                          {{ actividad.action }}
                        </span>
                      </td>

                      <td>{{ actividad.description }}</td>

                      <td>
                        {{ actividad.created_at | date:'dd/MM/yyyy HH:mm:ss' }}
                      </td>

                    </tr>
                  </tbody>

                </table>

              </div>

            </div>
          </div>

          <!-- Estadísticas de citas -->
<div class="row g-3 mb-4">

  <!-- Total de citas -->
  <div class="col-md-3">
    <div class="card bg-primary text-white border-0 h-100 shadow-sm">
      <div class="card-body">
        <h6>Total de citas</h6>
        <h2 class="fw-bold">{{ totalCitas }}</h2>
        <i class="bi bi-calendar-check-fill fs-3"></i>
      </div>
    </div>
  </div>

  <!-- Citas pendientes -->
  <div class="col-md-3">
    <div class="card bg-warning text-dark border-0 h-100 shadow-sm">
      <div class="card-body">
        <h6>Citas pendientes</h6>
        <h2 class="fw-bold">{{ citasPendientes }}</h2>
        <i class="bi bi-clock-history fs-3"></i>
      </div>
    </div>
  </div>

  <!-- Citas completadas -->
  <div class="col-md-3">
    <div class="card bg-success text-white border-0 h-100 shadow-sm">
      <div class="card-body">
        <h6>Citas completadas</h6>
        <h2 class="fw-bold">{{ citasCompletadas }}</h2>
        <i class="bi bi-check-circle-fill fs-3"></i>
      </div>
    </div>
  </div>

  <!-- Porcentaje de citas completadas -->
  <div class="col-md-3">
    <div class="card bg-dark text-white border-0 h-100 shadow-sm">
      <div class="card-body">
        <h6>Porcentaje completado</h6>
        <h2 class="fw-bold">{{ porcentajeCitasCompletadas }}%</h2>
        <i class="bi bi-graph-up-arrow fs-3"></i>
      </div>
    </div>
  </div>

</div>

          <!-- Citas veterinarias -->

          <div class="row g-3 mb-3">
  <div class="col-md-4">
    <label class="form-label">Filtrar por estado</label>

    <select class="form-select" [(ngModel)]="filtroEstado">
      <option value="Todos">Todas las citas</option>
      <option value="Pendiente">Pendientes</option>
      <option value="Completada">Completadas</option>
    </select>
  </div>

  <div class="col-md-4">
    <label class="form-label">Filtrar por fecha</label>

    <input
      type="date"
      class="form-control"
      [(ngModel)]="filtroFecha"
    />
  </div>

  <div class="col-md-4 d-flex align-items-end">
    <button
      class="btn btn-outline-secondary w-100"
      (click)="filtroEstado = 'Todos'; filtroFecha = ''"
    >
      <i class="bi bi-x-circle me-1"></i>
      Limpiar filtros
    </button>
  </div>
</div>

          <div class="card border-0 shadow-sm rounded-4 mb-4">
            <div class="card-body p-4">

              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">

                <h4 class="fw-bold mb-0">
                  <i class="bi bi-calendar-check text-primary me-2"></i>
                  Citas veterinarias de los clientes
                </h4>

                <button
                  class="btn btn-outline-primary btn-sm"
                  (click)="cargarCitas()"
                  [disabled]="cargandoCitas">

                  <i class="bi bi-arrow-clockwise"></i>
                  Actualizar citas

                </button>

              </div>

              <div *ngIf="cargandoCitas" class="text-center py-3">
                <div class="spinner-border text-primary"></div>
                <p class="mt-2">Cargando citas...</p>
              </div>

              <div *ngIf="errorCitas" class="alert alert-danger">
                {{ errorCitas }}
              </div>

              <div
                *ngIf="!cargandoCitas && !errorCitas && citas.length === 0"
                class="alert alert-info">

                Todavía no hay citas registradas.

              </div>

              <div
                class="table-responsive"
                *ngIf="!cargandoCitas && !errorCitas && citas.length > 0">

                <table class="table table-hover align-middle">

                  <thead class="table-light">
                    <tr>
                      <th>Cliente</th>
                      <th>Mascota</th>
                      <th>Tipo</th>
                      <th>Fecha</th>
                      <th>Hora</th>
                      <th>Motivo</th>
                      <th>Veterinario</th>
                      <th>Estado</th>
                      <th>Acciones</th>
                    </tr>
                  </thead>

                  <tbody>


                    <!-- Citas filtradas -->
                    <tr *ngFor="let cita of citasFiltradas">
                      <td>
                        {{ obtenerCorreoCliente(cita.userId) }}
                      </td>

                      <td>{{ cita.petName }}</td>
                      <td>{{ cita.petType }}</td>
                      <td>{{ cita.date | date:'dd/MM/yyyy' }}</td>
                      <td>{{ cita.time }}</td>
                      <td>{{ cita.reason }}</td>
                      <td>{{ cita.veterinarian }}</td>

                      <td>
                        <span
                          class="badge"
                          [ngClass]="cita.status === 'Completada'
                            ? 'bg-success'
                            : 'bg-warning text-dark'">
                          {{ cita.status || 'Pendiente' }}
                        </span>
                      </td>

                      <td>
                        <button
                          *ngIf="cita.status !== 'Completada'"
                          class="btn btn-sm btn-success"
                          (click)="completarCita(cita)">
                          <i class="bi bi-check-circle"></i>
                          Completar
                        </button>

                        <span
                          *ngIf="cita.status === 'Completada'"
                          class="text-success fw-semibold">
                          <i class="bi bi-check-circle-fill"></i>
                          Finalizada
                        </span>
                      </td>
                    </tr>

                    <!-- Sin resultados -->
                    <tr *ngIf="citasFiltradas.length === 0">
                      <td colspan="9" class="text-center text-muted py-4">
                        No se encontraron citas con esos filtros.
                      </td>
                    </tr>
                  </tbody>

                </table>

              </div>

            </div>
          </div>


<!-- Calendario general del administrador -->
<div class="card border-0 shadow-sm rounded-4 mb-4">
  <div class="card-body p-4">

    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-4">

      <h4 class="fw-bold mb-0">
        <i class="bi bi-calendar3 text-primary me-2"></i>
        Calendario general
      </h4>

      <div class="d-flex gap-2 align-items-center">
        <button
          class="btn btn-outline-primary btn-sm"
          (click)="mesAnterior()">
          <i class="bi bi-chevron-left"></i>
        </button>

        <strong class="text-capitalize">
          {{ nombreMes }}
        </strong>

        <button
          class="btn btn-outline-primary btn-sm"
          (click)="mesSiguiente()">
          <i class="bi bi-chevron-right"></i>
        </button>

        <button
          class="btn btn-primary btn-sm"
          (click)="irAHoy()">
          Hoy
        </button>
      </div>

    </div>

    <div class="row g-1 text-center mb-2">
      <div
        class="col"
        *ngFor="let dia of diasSemana">
        <strong class="text-muted">{{ dia }}</strong>
      </div>
    </div>

    <div class="row g-1">

      <div
        class="col-12"
        style="width: 14.2857%; flex: 0 0 14.2857%;"
        *ngFor="let fecha of diasCalendario">

        <button
          class="btn w-100 border rounded-3 py-2"
          [ngClass]="{
  'bg-light text-muted': !esMesActual(fecha),
  'border-primary border-2': fechaSeleccionada === obtenerFechaLocal(fecha),
  'btn-outline-primary': obtenerFechaLocal(fecha) === fechaHoy
}"
          (click)="seleccionarDia(fecha)">

          <span class="d-block">
            {{ fecha.getDate() }}
          </span>

          <span
            *ngIf="obtenerCitasDelDia(fecha).length > 0"
            class="badge bg-primary mt-1">

            {{ obtenerCitasDelDia(fecha).length }}

          </span>

        </button>

      </div>

    </div>

    <hr class="my-4">

    <h5 class="fw-bold mb-3">
      Citas del {{ fechaSeleccionada | date:'dd/MM/yyyy' }}
    </h5>

    <div
  *ngIf="obtenerCitasSeleccionadas().length === 0"
  class="alert alert-info mb-0">

  No hay citas registradas para este día.

</div>


<!-- Lista de citas del día seleccionado -->
<div
  *ngFor="let cita of obtenerCitasSeleccionadas()"
  class="card border-0 shadow-sm mb-3">

  <div class="card-body">

    <div class="d-flex justify-content-between align-items-start flex-wrap gap-2">

      <div>
        <h6 class="fw-bold mb-1">
          <i class="bi bi-clock text-primary me-2"></i>
          {{ cita.time }}
        </h6>

        <p class="mb-1">
          <strong>Mascota:</strong> {{ cita.petName }}
        </p>

        <p class="mb-1">
          <strong>Cliente:</strong>
          {{ obtenerCorreoCliente(cita.userId) }}
        </p>

        <p class="mb-1">
          <strong>Tipo:</strong> {{ cita.petType }}
        </p>

        <p class="mb-1">
          <strong>Motivo:</strong> {{ cita.reason }}
        </p>

        <p class="mb-0">
          <strong>Veterinario:</strong> {{ cita.veterinarian }}
        </p>
      </div>

      <span
        class="badge"
        [ngClass]="cita.status === 'Completada'
          ? 'bg-success'
          : 'bg-warning text-dark'">

        {{ cita.status || 'Pendiente' }}

      </span>

    </div>

  </div>
</div>

<!-- Expedientes de mascotas -->
<div class="card border-0 shadow-sm rounded-4 mb-4">
  <div class="card-body p-4">

    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
      <h4 class="fw-bold mb-0">
        <i class="bi bi-heart-pulse-fill text-primary me-2"></i>
        Expedientes de mascotas
      </h4>

      <button
        class="btn btn-outline-primary btn-sm"
        (click)="cargarMascotas()"
        [disabled]="cargandoMascotas">
        <i class="bi bi-arrow-clockwise"></i>
        Actualizar mascotas
      </button>
    </div>

    <p class="text-muted">
      Consulta las mascotas registradas por los clientes de PetCare.
    </p>

    <div class="mb-3">
      <input
        type="text"
        class="form-control"
        placeholder="Buscar por mascota, raza o propietario..."
        [(ngModel)]="busquedaMascotas">
    </div>

    <div *ngIf="cargandoMascotas" class="text-center py-4">
      <div class="spinner-border text-primary"></div>
      <p class="mt-2">Cargando expedientes...</p>
    </div>

    <div *ngIf="errorMascotas" class="alert alert-danger">
      {{ errorMascotas }}
    </div>

    <div
      *ngIf="!cargandoMascotas && !errorMascotas && mascotas.length === 0"
      class="alert alert-info">
      Todavía no hay mascotas registradas.
    </div>

    <div
      class="table-responsive"
      *ngIf="!cargandoMascotas && !errorMascotas && mascotasFiltradas.length > 0">

      <table class="table table-hover align-middle">
        <thead class="table-light">
          <tr>
            <th>Mascota</th>
            <th>Tipo</th>
            <th>Raza</th>
            <th>Edad</th>
            <th>Sexo</th>
            <th>Propietario</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let mascota of mascotasFiltradas">
            <td class="fw-semibold">
              <i class="bi bi-paw-fill text-primary me-2"></i>
              {{ mascota.name }}
            </td>

            <td>{{ mascota.type }}</td>
            <td>{{ mascota.breed || 'No especificada' }}</td>
            <td>{{ mascota.age }} años</td>
            <td>{{ mascota.sex || 'No identificado' }}</td>
            <td>{{ obtenerCorreoPropietario(mascota.user_id) }}</td>

            <td>
              <button
                class="btn btn-sm btn-outline-primary"
                (click)="verDetallesMascota(mascota)">
                <i class="bi bi-eye"></i>
                Ver expediente
              </button>
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <div
      *ngIf="!cargandoMascotas && !errorMascotas && mascotas.length > 0 && mascotasFiltradas.length === 0"
      class="alert alert-warning mb-0">
      No se encontraron mascotas con esa búsqueda.
    </div>

  </div>
</div>

<!-- Historiales médicos de los clientes -->
<div class="card border-0 shadow-sm rounded-4 mb-4">
  <div class="card-body p-4">

    <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
      <h4 class="fw-bold mb-0">
        <i class="bi bi-clipboard2-pulse-fill text-primary me-2"></i>
        Historiales médicos de los clientes
      </h4>

      <button
        class="btn btn-outline-primary btn-sm"
        (click)="cargarHistoriales()"
        [disabled]="cargandoHistoriales">

        <i class="bi bi-arrow-clockwise"></i>
        Actualizar historiales

      </button>
    </div>

    <p class="text-muted">
      Consulta las vacunas, consultas veterinarias y demás eventos médicos
      registrados para las mascotas de los clientes.
    </p>

    <!-- Cargando -->
    <div *ngIf="cargandoHistoriales" class="text-center py-4">
      <div class="spinner-border text-primary"></div>
      <p class="mt-2">Cargando historiales médicos...</p>
    </div>

    <!-- Error -->
    <div *ngIf="errorHistoriales" class="alert alert-danger">
      {{ errorHistoriales }}
    </div>

    <!-- Sin registros -->
    <div
      *ngIf="!cargandoHistoriales && !errorHistoriales && historiales.length === 0"
      class="alert alert-info">

      Todavía no hay historiales médicos registrados.

    </div>

    <!-- Tabla -->
    <div
      class="table-responsive"
      *ngIf="!cargandoHistoriales && !errorHistoriales && historiales.length > 0">

      <table class="table table-hover align-middle">

        <thead class="table-light">
          <tr>
            <th>Cliente</th>
            <th>Mascota</th>
            <th>Tipo</th>
            <th>Fecha</th>
            <th>Evento médico</th>
            <th>Veterinario</th>
            <th>Detalles</th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let registro of historiales">

            <td>
              {{ obtenerCorreoCliente(registro.userId) }}
            </td>

            <td class="fw-semibold">
              <i class="bi bi-paw-fill text-primary me-1"></i>
              {{ registro.petName }}
            </td>

            <td>{{ registro.petType }}</td>

            <td>{{ registro.date }}</td>

            <td>
              <span class="badge bg-info text-dark">
                {{ registro.eventType }}
              </span>
            </td>

            <td>
              {{ registro.veterinarian || 'No especificado' }}
            </td>

            <td style="min-width: 200px;">
              {{ registro.details }}
            </td>

          </tr>
        </tbody>

      </table>

    </div>

  </div>
</div>


<!-- Gestión de veterinarios -->
<div class="card border-0 shadow-sm rounded-4 mb-4">
  <div class="card-body p-4">

    <h4 class="fw-bold mb-3">
      <i class="bi bi-person-badge-fill text-primary me-2"></i>
      Gestión de veterinarios
    </h4>

    <p class="text-muted">
      Registra y administra los veterinarios de PetCare.
    </p>

    <!-- Mensajes -->
    <div *ngIf="mensajeVeterinarios" class="alert alert-success">
      {{ mensajeVeterinarios }}
    </div>

    <div *ngIf="errorVeterinarios" class="alert alert-danger">
      {{ errorVeterinarios }}
    </div>

    <!-- Formulario -->
    <div class="card bg-light border-0 rounded-3 mb-4">
      <div class="card-body">

        <h5 class="fw-bold mb-3">
          {{ veterinarioEditando ? 'Editar veterinario' : 'Registrar veterinario' }}
        </h5>

        <div class="row g-3">

          <div class="col-md-6">
            <label class="form-label">Nombre completo *</label>
            <input
              type="text"
              class="form-control"
              [(ngModel)]="nombreVeterinario"
              placeholder="Nombre del veterinario">
          </div>

          <div class="col-md-6">
            <label class="form-label">Especialidad *</label>
            <input
              type="text"
              class="form-control"
              [(ngModel)]="especialidadVeterinario"
              placeholder="Ej. Medicina general">
          </div>

          <div class="col-md-6">
            <label class="form-label">Correo electrónico</label>
            <input
              type="email"
              class="form-control"
              [(ngModel)]="correoVeterinario"
              placeholder="correo@ejemplo.com">
          </div>

          <div class="col-md-6">
            <label class="form-label">Teléfono</label>
            <input
              type="tel"
              class="form-control"
              [(ngModel)]="telefonoVeterinario"
              placeholder="Número de teléfono">
          </div>

        </div>

        <div class="d-flex gap-2 mt-3 flex-wrap">

          <button
            *ngIf="!veterinarioEditando"
            class="btn btn-primary"
            (click)="registrarVeterinario()">

            <i class="bi bi-person-plus-fill me-1"></i>
            Registrar veterinario
          </button>

          <button
            *ngIf="veterinarioEditando"
            class="btn btn-success"
            (click)="guardarCambiosVeterinario()">

            <i class="bi bi-save me-1"></i>
            Guardar cambios
          </button>

          <button
            class="btn btn-outline-secondary"
            (click)="limpiarFormularioVeterinario()">

            <i class="bi bi-x-circle me-1"></i>
            Limpiar
          </button>

        </div>

      </div>
    </div>

    <!-- Actualizar lista -->
    <div class="d-flex justify-content-between align-items-center mb-3">
      <h5 class="fw-bold mb-0">Veterinarios registrados</h5>

      <button
        class="btn btn-outline-primary btn-sm"
        (click)="cargarVeterinarios()"
        [disabled]="cargandoVeterinarios">

        <i class="bi bi-arrow-clockwise"></i>
        Actualizar
      </button>
    </div>

    <div *ngIf="cargandoVeterinarios" class="text-center py-4">
      <div class="spinner-border text-primary"></div>
      <p class="mt-2">Cargando veterinarios...</p>
    </div>

    <div
      *ngIf="!cargandoVeterinarios && !errorVeterinarios && veterinarios.length === 0"
      class="alert alert-info">

      Todavía no hay veterinarios registrados.

    </div>

    <!-- Tabla -->
    <div
      class="table-responsive"
      *ngIf="!cargandoVeterinarios && veterinarios.length > 0">

      <table class="table table-hover align-middle">

        <thead class="table-light">
          <tr>
            <th>Nombre</th>
            <th>Especialidad</th>
            <th>Correo</th>
            <th>Teléfono</th>
            <th>Estado</th>
            <th>Acciones</th>
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let veterinario of veterinarios">

            <td class="fw-semibold">
              {{ veterinario.name }}
            </td>

            <td>{{ veterinario.specialty }}</td>

            <td>{{ veterinario.email || 'No registrado' }}</td>

            <td>{{ veterinario.phone || 'No registrado' }}</td>

            <td>
              <span
                class="badge"
                [ngClass]="veterinario.active ? 'bg-success' : 'bg-secondary'">

                {{ veterinario.active ? 'Activo' : 'Inactivo' }}

              </span>
            </td>

            <td>
              <div class="d-flex gap-2">

                <button
                  class="btn btn-sm btn-outline-primary"
                  (click)="editarVeterinario(veterinario)"
                  title="Editar">

                  <i class="bi bi-pencil-fill"></i>
                </button>

                <button
                  class="btn btn-sm"
                  [ngClass]="veterinario.active ? 'btn-outline-danger' : 'btn-outline-success'"
                  (click)="cambiarEstadoVeterinario(veterinario)">

                  {{ veterinario.active ? 'Desactivar' : 'Activar' }}

                </button>

                <button
  type="button"
  class="btn btn-outline-danger btn-sm"
  (click)="eliminarVeterinario(veterinario)"
  title="Eliminar veterinario"
>
  <i class="bi bi-trash"></i>
</button>

              </div>
            </td>

          </tr>
        </tbody>

      </table>

    </div>

  </div>
</div>


<!-- Detalles de la mascota seleccionada -->
<div
  *ngIf="mascotaSeleccionada"
  class="card border-primary mt-4 mb-4">

  <div class="card-header bg-primary text-white d-flex justify-content-between align-items-center">
    <h5 class="mb-0">
      <i class="bi bi-heart-pulse me-2"></i>
      Expediente de {{ mascotaSeleccionada.name }}
    </h5>

    <button
      class="btn btn-sm btn-light"
      (click)="cerrarDetallesMascota()">
      <i class="bi bi-x-lg"></i>
    </button>
  </div>

  <div class="card-body">
    <div class="row g-3">

      <div class="col-md-6">
        <strong>Nombre:</strong>
        {{ mascotaSeleccionada.name }}
      </div>

      <div class="col-md-6">
        <strong>Tipo:</strong>
        {{ mascotaSeleccionada.type }}
      </div>

      <div class="col-md-6">
        <strong>Raza:</strong>
        {{ mascotaSeleccionada.breed || 'No especificada' }}
      </div>

      <div class="col-md-6">
        <strong>Edad:</strong>
        {{ mascotaSeleccionada.age }} años
      </div>

      <div class="col-md-6">
        <strong>Sexo:</strong>
        {{ mascotaSeleccionada.sex || 'No identificado' }}
      </div>

      <div class="col-md-6">
        <strong>Fecha de nacimiento:</strong>
        {{ mascotaSeleccionada.birthDate || 'No registrada' }}
      </div>

      <div class="col-md-6">
        <strong>Peso:</strong>
        {{ mascotaSeleccionada.weight ?? 'No registrado' }}
        <span *ngIf="mascotaSeleccionada.weight != null">kg</span>
      </div>

      <div class="col-md-6">
        <strong>Color:</strong>
        {{ mascotaSeleccionada.color || 'No registrado' }}
      </div>

      <div class="col-md-6">
        <strong>Personalidad:</strong>
        {{ mascotaSeleccionada.personality || 'No registrada' }}
      </div>

      <div class="col-md-6">
        <strong>Propietario:</strong>
        {{ obtenerCorreoPropietario(mascotaSeleccionada.user_id) }}
      </div>

      <div class="col-12">
        <strong>Descripción:</strong>
        <p>{{ mascotaSeleccionada.description || 'Sin descripción' }}</p>
      </div>

      <div class="col-12">
        <strong>Observaciones:</strong>
        <p>{{ mascotaSeleccionada.observations || 'Sin observaciones' }}</p>
      </div>

    </div>

    <hr>

    <button
      class="btn btn-secondary"
      (click)="cerrarDetallesMascota()">
      Cerrar expediente
    </button>
  </div>
</div>

          <!-- Filtro por rol -->
          <div class="mb-4">
            <label class="form-label fw-semibold">
              Filtrar por tipo de cuenta
            </label>

            <select
              class="form-select"
              [(ngModel)]="filtroRol"
              (change)="filtrarUsuarios()">

              <option value="todos">Todos los usuarios</option>
              <option value="cliente">Clientes</option>
              <option value="admin">Administradores</option>

            </select>
          </div>

          <!-- Cargando usuarios -->
          <div *ngIf="loading" class="text-center py-4">
            <div class="spinner-border text-primary"></div>
            <p class="mt-2">Cargando usuarios...</p>
          </div>

          <!-- Error de usuarios -->
          <div *ngIf="error" class="alert alert-danger">
            {{ error }}
          </div>

          <!-- Sin usuarios -->
          <div
            *ngIf="!loading && !error && usuarios.length === 0"
            class="alert alert-info">

            No hay usuarios registrados.

          </div>

          <!-- Sin resultados -->
          <div
            *ngIf="!loading && usuarios.length > 0 && usuariosFiltrados.length === 0"
            class="alert alert-warning">

            No se encontraron usuarios con esos criterios.

          </div>

          <!-- Tabla de usuarios -->
          <div
            id="usuarios"
            class="table-responsive"
            *ngIf="!loading && usuariosFiltrados.length > 0">

            <table class="table table-hover align-middle">

              <thead class="table-light">
                <tr>
                  <th>Correo electrónico</th>
                  <th>Rol</th>
                  <th>Fecha de registro</th>
                  <th>Acciones</th>
                </tr>
              </thead>

              <tbody>
                <tr *ngFor="let usuario of usuariosFiltrados">

                  <td>{{ usuario.email }}</td>

                  <td>
                    <span
                      class="badge"
                      [ngClass]="usuario.role === 'admin'
                        ? 'bg-primary'
                        : 'bg-success'">

                      {{ usuario.role }}

                    </span>
                  </td>

                  <td>
                    {{ usuario.created_at
                      ? (usuario.created_at | date:'dd/MM/yyyy HH:mm')
                      : 'No disponible' }}
                  </td>

                  <td>
                    <button
                      class="btn btn-sm btn-outline-primary"
                      (click)="verDetalles(usuario)">

                      <i class="bi bi-eye"></i>
                      Ver detalles

                    </button>
                  </td>

                </tr>
              </tbody>

            </table>
          </div>

          <!-- Detalles del usuario -->
          <div
            *ngIf="usuarioSeleccionado"
            class="card border-primary mt-4">

            <div class="card-header bg-primary text-white">
              <h5 class="mb-0">
                <i class="bi bi-person-circle"></i>
                Detalles del usuario
              </h5>
            </div>

            <div class="card-body">

              <p>
                <strong>Correo electrónico:</strong>
                {{ usuarioSeleccionado.email }}
              </p>

              <p>
                <strong>Identificador:</strong>
                <span class="text-break">
                  {{ usuarioSeleccionado.id }}
                </span>
              </p>

              <p>
                <strong>Rol:</strong>
                <span
                  class="badge"
                  [ngClass]="usuarioSeleccionado.role === 'admin'
                    ? 'bg-primary'
                    : 'bg-success'">

                  {{ usuarioSeleccionado.role }}

                </span>
              </p>

              <p>
                <strong>Fecha de registro:</strong>
                {{ usuarioSeleccionado.created_at
                  ? (usuarioSeleccionado.created_at | date:'dd/MM/yyyy HH:mm')
                  : 'No disponible' }}
              </p>

              <button
                class="btn btn-secondary"
                (click)="cerrarDetalles()">

                Cerrar detalles

              </button>

            </div>
          </div>

          <hr>

          <!-- Cerrar sesión -->
          <button
            class="btn btn-danger"
            (click)="cerrarSesion()">

            <i class="bi bi-box-arrow-right"></i>
            Cerrar sesión

          </button>

        </div>
      </div>
    </div>
  `
})
export class Admin implements OnInit {

  @ViewChild('graficaUsuarios')
  graficaUsuarios!: ElementRef<HTMLCanvasElement>;

  grafica?: Chart;

  usuarios: AdminUser[] = [];
  usuariosFiltrados: AdminUser[] = [];
  actividades: ActivityLog[] = [];
  citas: AdminAppointment[] = [];

  // Expedientes de mascotas
mascotas: PetFirestore[] = [];
mascotaSeleccionada: PetFirestore | null = null;
cargandoMascotas = false;
errorMascotas = '';
busquedaMascotas = '';
// Historiales médicos de todos los clientes
historiales: AdminHealthRecord[] = [];
cargandoHistoriales = false;
errorHistoriales = '';

  usuarioSeleccionado: AdminUser | null = null;

  filtroEstado: 'Todos' | 'Pendiente' | 'Completada' = 'Todos';
filtroFecha = '';

// Gestión de veterinarios
veterinarios: Veterinarian[] = [];

cargandoVeterinarios = false;
errorVeterinarios = '';
mensajeVeterinarios = '';
  mensajeUsuarios = '';

// Formulario
nombreVeterinario = '';
especialidadVeterinario = '';
correoVeterinario = '';
telefonoVeterinario = '';

veterinarioEditando: Veterinarian | null = null;

// Calendario general del administrador
fechaCalendario: Date = new Date();
fechaSeleccionada: string = this.obtenerFechaLocal(new Date());
get fechaHoy(): string {
  return this.obtenerFechaLocal(new Date());
}

diasSemana: string[] = [
  'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'
];

  busqueda = '';
  filtroRol = 'todos';

  loading = true;
  error = '';

  cargandoActividad = true;
  errorActividad = '';

  cargandoCitas = true;
  errorCitas = '';

  get citasFiltradas(): AdminAppointment[] {
  return this.citas.filter(cita => {
    const estado = cita.status ?? 'Pendiente';

    const coincideEstado =
      this.filtroEstado === 'Todos' ||
      estado === this.filtroEstado;

    const coincideFecha =
      !this.filtroFecha ||
      cita.date === this.filtroFecha;

    return coincideEstado && coincideFecha;
  });

  

}

// Obtener fecha en formato YYYY-MM-DD
obtenerFechaLocal(fecha: Date): string {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, '0');
  const dia = String(fecha.getDate()).padStart(2, '0');

  return `${anio}-${mes}-${dia}`;
}

// Nombre del mes actual
get nombreMes(): string {
  return this.fechaCalendario.toLocaleDateString('es-MX', {
    month: 'long',
    year: 'numeric'
  });
}

// Estadísticas generales de citas

get totalCitas(): number {
  return this.citas.length;
}

get citasPendientes(): number {
  return this.citas.filter(
    cita => (cita.status ?? 'Pendiente') === 'Pendiente'
  ).length;
}

get citasCompletadas(): number {
  return this.citas.filter(
    cita => cita.status === 'Completada'
  ).length;
}

get porcentajeCitasCompletadas(): number {
  if (this.totalCitas === 0) {
    return 0;
  }

  return Math.round(
    (this.citasCompletadas / this.totalCitas) * 100
  );
}

// Generar los 42 días del calendario
get diasCalendario(): Date[] {
  const anio = this.fechaCalendario.getFullYear();
  const mes = this.fechaCalendario.getMonth();

  const primerDia = new Date(anio, mes, 1);

  const desplazamiento =
    (primerDia.getDay() + 6) % 7;

  const inicio = new Date(anio, mes, 1 - desplazamiento);

  return Array.from({ length: 42 }, (_, i) => {
    return new Date(
      inicio.getFullYear(),
      inicio.getMonth(),
      inicio.getDate() + i
    );
  });
}

// Comprobar si el día pertenece al mes visible
esMesActual(fecha: Date): boolean {
  return fecha.getMonth() === this.fechaCalendario.getMonth() &&
    fecha.getFullYear() === this.fechaCalendario.getFullYear();
}

// Obtener las citas de un día
obtenerCitasDelDia(fecha: Date): AdminAppointment[] {
  const fechaTexto = this.obtenerFechaLocal(fecha);

  return this.citas.filter(cita => cita.date === fechaTexto);
}

// Obtener citas del día seleccionado
obtenerCitasSeleccionadas(): AdminAppointment[] {
  return this.citas.filter(
    cita => cita.date === this.fechaSeleccionada
  );
}

// Seleccionar un día
seleccionarDia(fecha: Date): void {
  this.fechaSeleccionada = this.obtenerFechaLocal(fecha);
}

// Mes anterior
mesAnterior(): void {
  this.fechaCalendario = new Date(
    this.fechaCalendario.getFullYear(),
    this.fechaCalendario.getMonth() - 1,
    1
  );
}

// Mes siguiente
mesSiguiente(): void {
  this.fechaCalendario = new Date(
    this.fechaCalendario.getFullYear(),
    this.fechaCalendario.getMonth() + 1,
    1
  );
}

// Regresar al mes y día actuales
irAHoy(): void {
  this.fechaCalendario = new Date();
  this.fechaSeleccionada = this.obtenerFechaLocal(new Date());
}

  constructor(
  private authService: AuthService,
  private router: Router,
  private cdr: ChangeDetectorRef,
  private appointmentService: AppointmentService,
  private petService: PetFirestoreService,
  private healthRecordService: HealthRecordService,
  private veterinarianService: VeterinarianService
) {}

  ngOnInit(): void {
  this.cargarUsuarios();
  this.cargarActividad();
  this.cargarCitas();
  this.cargarMascotas();
  this.cargarHistoriales();
  this.cargarVeterinarios();
}

  // Buscar correo del propietario de una mascota
obtenerCorreoPropietario(userId?: string): string {
  if (!userId) {
    return 'No disponible';
  }

  const usuario = this.usuarios.find(
    usuario => usuario.id === userId
  );

  return usuario?.email || 'No disponible';
}

// Filtrar mascotas
get mascotasFiltradas(): PetFirestore[] {
  const texto = this.busquedaMascotas.toLowerCase().trim();

  return this.mascotas.filter(mascota => {
    const nombre = mascota.name?.toLowerCase() || '';
    const tipo = mascota.type?.toLowerCase() || '';
    const raza = mascota.breed?.toLowerCase() || '';
    const propietario = this.obtenerCorreoPropietario(
      mascota.user_id
    ).toLowerCase();

    return nombre.includes(texto) ||
      tipo.includes(texto) ||
      raza.includes(texto) ||
      propietario.includes(texto);
  });
}

  // Cargar expedientes de mascotas
async cargarMascotas(): Promise<void> {
  this.cargandoMascotas = true;
  this.errorMascotas = '';

  try {
    this.mascotas = await this.petService.getPets();

    console.log('Mascotas recibidas:', this.mascotas);

  } catch (error: any) {
    this.errorMascotas =
      error.message || 'No se pudieron cargar las mascotas.';

    console.error('Error al cargar mascotas:', error);

  } finally {
    this.cargandoMascotas = false;
    this.cdr.detectChanges();
  }
}

// Cargar historiales médicos de todos los clientes
async cargarHistoriales(): Promise<void> {
  this.cargandoHistoriales = true;
  this.errorHistoriales = '';

  try {
    this.historiales =
      await this.healthRecordService.getAdminRecords();

    console.log('Historiales médicos recibidos:', this.historiales);

  } catch (error: any) {
    this.errorHistoriales =
      error.message || 'No se pudieron cargar los historiales médicos.';

    console.error('Error al cargar historiales médicos:', error);

  } finally {
    this.cargandoHistoriales = false;
    this.cdr.detectChanges();
  }
}

// Cargar veterinarios
async cargarVeterinarios(): Promise<void> {
  this.cargandoVeterinarios = true;
  this.errorVeterinarios = '';

  try {
    this.veterinarios =
      await this.veterinarianService.getVeterinarians();

  } catch (error: any) {
    this.errorVeterinarios =
      error.message || 'No se pudieron cargar los veterinarios.';

    console.error('Error al cargar veterinarios:', error);

  } finally {
    this.cargandoVeterinarios = false;
    this.cdr.detectChanges();
  }
}

// Registrar veterinario
async registrarVeterinario(): Promise<void> {
  if (
    !this.nombreVeterinario.trim() ||
    !this.especialidadVeterinario.trim()
  ) {
    this.errorVeterinarios =
      'El nombre y la especialidad son obligatorios.';
    return;
  }

  try {
    await this.veterinarianService.addVeterinarian({
      name: this.nombreVeterinario.trim(),
      specialty: this.especialidadVeterinario.trim(),
      email: this.correoVeterinario.trim(),
      phone: this.telefonoVeterinario.trim(),
      active: true
    });

    this.limpiarFormularioVeterinario();
    this.mensajeVeterinarios = 'Veterinario registrado correctamente.';
    await this.cargarVeterinarios();

  } catch (error: any) {
    this.errorVeterinarios =
      error.message || 'No se pudo registrar el veterinario.';
  }

  this.cdr.detectChanges();
}

// Preparar edición
editarVeterinario(veterinario: Veterinarian): void {
  this.veterinarioEditando = veterinario;

  this.nombreVeterinario = veterinario.name;
  this.especialidadVeterinario = veterinario.specialty;
  this.correoVeterinario = veterinario.email;
  this.telefonoVeterinario = veterinario.phone;

  this.mensajeVeterinarios = '';
  this.errorVeterinarios = '';
}

// Guardar cambios
async guardarCambiosVeterinario(): Promise<void> {
  if (!this.veterinarioEditando) {
    return;
  }

  if (
    !this.nombreVeterinario.trim() ||
    !this.especialidadVeterinario.trim()
  ) {
    this.errorVeterinarios =
      'El nombre y la especialidad son obligatorios.';
    return;
  }

  try {
    await this.veterinarianService.updateVeterinarian(
      this.veterinarioEditando.id,
      {
        name: this.nombreVeterinario.trim(),
        specialty: this.especialidadVeterinario.trim(),
        email: this.correoVeterinario.trim(),
        phone: this.telefonoVeterinario.trim()
      }
    );

    this.veterinarioEditando = null;
    this.limpiarFormularioVeterinario();

    this.mensajeVeterinarios = 'Veterinario actualizado correctamente.';

    await this.cargarVeterinarios();

  } catch (error: any) {
    this.errorVeterinarios =
      error.message || 'No se pudieron guardar los cambios.';
  }

  this.cdr.detectChanges();
}

// Activar o desactivar
async cambiarEstadoVeterinario(
  veterinario: Veterinarian
): Promise<void> {
  try {
    await this.veterinarianService.updateVeterinarian(
      veterinario.id,
      { active: !veterinario.active }
    );

    await this.cargarVeterinarios();

    this.mensajeVeterinarios =
      'Estado del veterinario actualizado.';

  } catch (error: any) {
    this.errorVeterinarios =
      error.message || 'No se pudo cambiar el estado.';
  }

  this.cdr.detectChanges();
}

async eliminarVeterinario(veterinario: Veterinarian): Promise<void> {
  const confirmar = confirm(
    `¿Estás seguro de eliminar al veterinario ${veterinario.name}?`
  );

  if (!confirmar) {
    return;
  }

  try {
    await this.veterinarianService.deleteVeterinarian(veterinario.id);

    this.mensajeVeterinarios = 'Veterinario eliminado correctamente.';
    this.errorVeterinarios = '';

    await this.cargarVeterinarios();

  } catch (error) {
    console.error('Error al eliminar veterinario:', error);
    this.errorVeterinarios = 'No se pudo eliminar el veterinario.';
    this.mensajeVeterinarios = '';
  }
}

// Limpiar formulario
limpiarFormularioVeterinario(): void {
  this.nombreVeterinario = '';
  this.especialidadVeterinario = '';
  this.correoVeterinario = '';
  this.telefonoVeterinario = '';
  this.veterinarioEditando = null;
}

// Consultar expediente de una mascota
verDetallesMascota(mascota: PetFirestore): void {
  this.mascotaSeleccionada = mascota;
}

// Cerrar expediente
cerrarDetallesMascota(): void {
  this.mascotaSeleccionada = null;
}
  // Cargar usuarios
  async cargarUsuarios(): Promise<void> {
    this.loading = true;
    this.error = '';

    this.cdr.detectChanges();

    try {
      this.usuarios = await this.authService.getAdminUsers();

      this.filtrarUsuarios();

      console.log('Usuarios recibidos:', this.usuarios);

    } catch (error: any) {
      this.error =
        error.message || 'No se pudieron cargar los usuarios.';

      console.error('Error al cargar usuarios:', error);

    } finally {
      this.loading = false;

      this.cdr.detectChanges();

      this.actualizarGrafica();
    }
  }

  // Cargar historial de actividad
  async cargarActividad(): Promise<void> {
    this.cargandoActividad = true;
    this.errorActividad = '';

    try {
      this.actividades =
        await this.authService.getActivityLogs();

    } catch (error: any) {
      this.errorActividad =
        error.message || 'No se pudo cargar el historial.';

      console.error('Error al cargar actividades:', error);

    } finally {
      this.cargandoActividad = false;
      this.cdr.detectChanges();
    }
  }

  // Cargar citas
  async cargarCitas(): Promise<void> {
    this.cargandoCitas = true;
    this.errorCitas = '';

    try {
      this.citas =
        await this.appointmentService.getAdminAppointments();

      this.citas.sort((a, b) => {
        const fechaA =
          new Date(`${a.date}T${a.time}`).getTime();

        const fechaB =
          new Date(`${b.date}T${b.time}`).getTime();

        return fechaA - fechaB;
      });

      console.log('Citas recibidas:', this.citas);

    } catch (error: any) {
      this.errorCitas =
        error.message || 'No se pudieron cargar las citas.';

      console.error('Error al cargar citas:', error);

    } finally {
      this.cargandoCitas = false;
      this.cdr.detectChanges();
    }
  }

  // Completar cita
  async completarCita(cita: AdminAppointment): Promise<void> {
    if (cita.status === 'Completada') {
      return;
    }

    try {
      await this.appointmentService.markCompleted(cita.id);

      cita.status = 'Completada';

      this.cdr.detectChanges();

      console.log('Cita completada:', cita.id);

    } catch (error: any) {
      console.error('Error al completar cita:', error);

      this.errorCitas =
        error.message || 'No se pudo completar la cita.';
    }
  }

  // Buscar correo del cliente
  obtenerCorreoCliente(userId: string): string {
    const usuario = this.usuarios.find(
      usuario => usuario.id === userId
    );

    return usuario?.email || 'No disponible';
  }

  // Filtrar usuarios
  filtrarUsuarios(): void {
    const texto = this.busqueda.toLowerCase().trim();

    this.usuariosFiltrados = this.usuarios.filter(usuario => {
      const coincideCorreo = usuario.email
        .toLowerCase()
        .includes(texto);

      const coincideRol =
        this.filtroRol === 'todos' ||
        usuario.role === this.filtroRol;

      return coincideCorreo && coincideRol;
    });
  }

  // Contar clientes
  contarClientes(): number {
    return this.usuarios.filter(
      usuario => usuario.role === 'cliente'
    ).length;
  }

  // Contar administradores
  contarAdministradores(): number {
    return this.usuarios.filter(
      usuario => usuario.role === 'admin'
    ).length;
  }

  contarUltimos7Dias(): number {
    const hoy = new Date();
    const hace7Dias = new Date();

    hace7Dias.setDate(hoy.getDate() - 7);

    return this.usuarios.filter(usuario => {
      const fecha = new Date(usuario.created_at);

      return fecha >= hace7Dias && fecha <= hoy;
    }).length;
  }

  // Actualizar gráfica
  actualizarGrafica(): void {
    if (!this.graficaUsuarios) {
      return;
    }

    if (this.grafica) {
      this.grafica.destroy();
    }

    this.grafica = new Chart(
      this.graficaUsuarios.nativeElement,
      {
        type: 'doughnut',

        data: {
          labels: ['Clientes', 'Administradores'],

          datasets: [{
            data: [
              this.contarClientes(),
              this.contarAdministradores()
            ],
            backgroundColor: [
              '#198754',
              '#0d6efd'
            ],
            borderWidth: 2
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: true,

          plugins: {
            legend: {
              position: 'bottom'
            }
          }
        }
      }
    );
  }

  // Ver detalles
  verDetalles(usuario: AdminUser): void {
    this.usuarioSeleccionado = usuario;
  }

  // Cerrar detalles
  cerrarDetalles(): void {
    this.usuarioSeleccionado = null;
  }

  async cambiarEstadoUsuario(usuario: AdminUser): Promise<void> {
  if (usuario.role !== 'cliente') {
    return;
  }

  const nuevoEstado = !usuario.is_active;

  const accion = nuevoEstado ? 'activar' : 'desactivar';

  const confirmado = confirm(
    `¿Estás seguro de que deseas ${accion} la cuenta de ${usuario.email}?`
  );

  if (!confirmado) {
    return;
  }

  try {
    const mensaje = await this.authService.updateUserStatus(
      usuario.id,
      nuevoEstado
    );

    usuario.is_active = nuevoEstado;

    this.usuarios = [...this.usuarios];
    this.filtrarUsuarios();

    this.mensajeUsuarios = mensaje;

    this.cdr.detectChanges();

  } catch (error: any) {
    this.error = error.message || 'No se pudo cambiar el estado de la cuenta.';
    console.error('Error al cambiar estado:', error);
  }
}

  // Cerrar sesión
  async cerrarSesion(): Promise<void> {
    if (this.grafica) {
      this.grafica.destroy();
    }

    await this.authService.logout();

    await this.router.navigate(['/login']);
  }
}
