import {
  Component,
  OnInit,
  ChangeDetectorRef,
  ViewChild,
  ElementRef
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth';
import { AppointmentService, AdminAppointment } from '../../services/appointment';
import {
  Chart,
  DoughnutController,
  ArcElement,
  Tooltip,
  Legend
} from 'chart.js';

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
      *ngIf="!cargandoActividad && actividades.length > 0">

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

            <td>
              {{ actividad.description }}
            </td>

            <td>
              {{ actividad.created_at
                | date:'dd/MM/yyyy HH:mm:ss' }}
            </td>

          </tr>

        </tbody>

      </table>

    </div>

  </div>

</div>


<!-- Citas veterinarias -->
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
          </tr>
        </thead>

        <tbody>
          <tr *ngFor="let cita of citas">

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

          </tr>
        </tbody>

      </table>

    </div>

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

          <!-- Cargando -->
          <div *ngIf="loading" class="text-center py-4">
            <div class="spinner-border text-primary"></div>
            <p class="mt-2">Cargando usuarios...</p>
          </div>

          <!-- Error -->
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

          <!-- Tabla -->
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
cargandoCitas = true;
errorCitas = '';

cargandoActividad = true;
errorActividad = '';
  usuarioSeleccionado: AdminUser | null = null;

  busqueda = '';
  filtroRol = 'todos';

  loading = true;
  error = '';

  constructor(
  private authService: AuthService,
  private router: Router,
  private cdr: ChangeDetectorRef,
  private appointmentService: AppointmentService
) {}

 ngOnInit(): void {
  this.cargarUsuarios();
  this.cargarActividad();
  this.cargarCitas();
}

async cargarCitas(): Promise<void> {
  this.cargandoCitas = true;
  this.errorCitas = '';

  try {
    this.citas = await this.appointmentService.getAdminAppointments();

    this.citas.sort((a, b) => {
      const fechaA = new Date(`${a.date}T${a.time}`).getTime();
      const fechaB = new Date(`${b.date}T${b.time}`).getTime();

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

  async cargarUsuarios(): Promise<void> {
    this.loading = true;
    this.error = '';
    this.cdr.detectChanges();

    try {
      this.usuarios = await this.authService.getAdminUsers();

      this.filtrarUsuarios();

      console.log('Usuarios recibidos:', this.usuarios);

    } catch (error: any) {
      this.error = error.message ||
        'No se pudieron cargar los usuarios.';

      console.error('Error al cargar usuarios:', error);

    } finally {
      this.loading = false;
      this.cdr.detectChanges();

      this.actualizarGrafica();
    }
  }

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

  contarClientes(): number {
    return this.usuarios.filter(
      usuario => usuario.role === 'cliente'
    ).length;
  }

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

  obtenerCorreoCliente(userId: string): string {
  const usuario = this.usuarios.find(
    usuario => usuario.id === userId
  );

  return usuario?.email || 'No disponible';
}


  verDetalles(usuario: AdminUser): void {
    this.usuarioSeleccionado = usuario;
  }

  cerrarDetalles(): void {
    this.usuarioSeleccionado = null;
  }

  async cerrarSesion(): Promise<void> {
    if (this.grafica) {
      this.grafica.destroy();
    }

    await this.authService.logout();
    await this.router.navigate(['/login']);
  }
}
