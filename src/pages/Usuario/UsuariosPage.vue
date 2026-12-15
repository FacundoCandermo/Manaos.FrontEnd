<template>
  <q-page padding>
    <q-card class="q-pa-md">
      <div class="row items-center q-gutter-sm">
        <div class="text-h6">Usuarios</div>
        <q-space />
        <q-input v-model="filtro" dense outlined placeholder="Buscar" debounce="300" style="width: 220px">
          <template #append>
            <q-icon v-if="filtro === ''" name="search" />
            <q-icon v-else name="close" class="cursor-pointer" @click="filtro = ''" />
          </template>
        </q-input>
        <q-btn round unelevated color="primary" icon="add" @click="abrirAlta">
          <q-tooltip>Nuevo usuario</q-tooltip>
        </q-btn>
        <q-btn flat round icon="refresh" :loading="usuarioStore.loading" @click="recargar">
          <q-tooltip>Actualizar</q-tooltip>
        </q-btn>
      </div>

      <q-card-section>
        <q-table
          :rows="usuarioStore.usuarios"
          :columns="columns"
          row-key="id"
          :filter="filtro"
          :loading="usuarioStore.loading"
          :rows-per-page-options="[10, 20, 50, 0]"
          no-data-label="No hay usuarios para mostrar"
          loading-label="Cargando usuarios..."
        >
          <template #body-cell-roles="props">
            <q-td>
              <q-chip
                v-for="rol in props.row.roles"
                :key="rol"
                dense
                :color="rol === 'Administrador' ? 'orange' : 'secondary'"
                text-color="white"
                :label="rol"
              />
            </q-td>
          </template>

          <template #body-cell-estado="props">
            <q-td>
              <q-badge :color="props.row.bloqueado ? 'negative' : 'positive'" :label="props.row.bloqueado ? 'Bloqueado' : 'Activo'" />
            </q-td>
          </template>

          <!-- El usuario logueado no se puede eliminar ni bloquear; el span deja ver el tooltip con el boton deshabilitado -->
          <template #body-cell-acciones="props">
            <q-td class="text-right">
              <q-btn dense flat color="primary" icon="edit" @click="abrirEdicion(props.row.id)">
                <q-tooltip>Editar</q-tooltip>
              </q-btn>
              <q-btn dense flat color="primary" icon="key" @click="abrirCambioPassword(props.row)">
                <q-tooltip>Cambiar contraseña</q-tooltip>
              </q-btn>
              <q-btn
                v-if="props.row.bloqueado"
                dense
                flat
                color="positive"
                icon="lock_open"
                @click="desbloquear(props.row.id)"
              >
                <q-tooltip>Desbloquear</q-tooltip>
              </q-btn>
              <span v-else class="inline-block">
                <q-btn
                  dense
                  flat
                  color="warning"
                  icon="lock"
                  :disable="esLogueado(props.row)"
                  @click="confirmarBloqueo(props.row.id)"
                />
                <q-tooltip>{{ esLogueado(props.row) ? 'No podés bloquear tu propio usuario' : 'Bloquear' }}</q-tooltip>
              </span>
              <span class="inline-block">
                <q-btn
                  dense
                  flat
                  color="negative"
                  icon="delete"
                  :disable="esLogueado(props.row)"
                  @click="confirmarBaja(props.row.id)"
                />
                <q-tooltip>{{ esLogueado(props.row) ? 'No podés eliminar tu propio usuario' : 'Eliminar' }}</q-tooltip>
              </span>
            </q-td>
          </template>
        </q-table>
      </q-card-section>

      <q-banner v-if="usuarioStore.error" class="bg-negative text-white" rounded>
        {{ usuarioStore.error }}
      </q-banner>
    </q-card>

    <q-dialog v-model="mostrarFormulario">
      <UsuarioCreate :edit-id="editId" @close="cerrarFormulario" />
    </q-dialog>

    <q-dialog v-model="mostrarCambioPassword">
      <CambiarPassword
        v-if="usuarioPassword"
        :usuario-id="usuarioPassword.id"
        :nombre="nombreCompleto(usuarioPassword)"
        @close="mostrarCambioPassword = false"
      />
    </q-dialog>

    <!-- Confirmacion de baja o de bloqueo -->
    <q-dialog v-model="confirmando">
      <q-card>
        <q-card-section class="row items-center">
          <q-icon name="warning" color="warning" size="sm" class="q-mr-sm" />
          <span class="text-h6">Confirmar</span>
        </q-card-section>
        <q-card-section>
          {{ accion === 'borrar'
            ? 'Se va a eliminar el usuario. Esta accion no se puede deshacer.'
            : 'Se va a bloquear el usuario. No va a poder iniciar sesión hasta que lo desbloquees.' }}
        </q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" v-close-popup />
          <q-btn
            flat
            :label="accion === 'borrar' ? 'Eliminar' : 'Bloquear'"
            color="negative"
            @click="ejecutarAccion"
          />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { useUsuarioStore } from 'stores/usuario';
import { useAuthStore } from 'stores/auth';
import type { UsuarioResponseDto } from 'src/models/Usuario/UsuarioResponseDto';
import UsuarioCreate from 'src/components/Usuario/UsuarioCreate.vue';
import CambiarPassword from 'src/components/Usuario/CambiarPassword.vue';
import { notificarErrorApi } from 'src/utils/notificar';

const usuarioStore = useUsuarioStore();
const auth = useAuthStore();

const filtro = ref('');
const mostrarFormulario = ref(false);
const editId = ref<string | null>(null);
const mostrarCambioPassword = ref(false);
const usuarioPassword = ref<UsuarioResponseDto | null>(null);
const confirmando = ref(false);
const accion = ref<'borrar' | 'bloquear'>('borrar');
const idSeleccionado = ref<string | null>(null);

function nombreCompleto(u: UsuarioResponseDto) {
  return `${u.nombres} ${u.apellidos}`;
}

const columns: QTableColumn<UsuarioResponseDto>[] = [
  { name: 'nombre', label: 'Nombre completo', field: (u) => nombreCompleto(u), align: 'left', sortable: true },
  { name: 'email', label: 'Email', field: 'email', align: 'left', sortable: true },
  { name: 'userName', label: 'Usuario', field: 'userName', align: 'left', sortable: true },
  { name: 'roles', label: 'Roles', field: (u) => u.roles.join(' '), align: 'left', sortable: false },
  { name: 'estado', label: 'Estado', field: (u) => (u.bloqueado ? 'Bloqueado' : 'Activo'), align: 'left', sortable: true },
  { name: 'acciones', label: 'Acciones', field: 'id', align: 'right', sortable: false },
];

// El usuario logueado se reconoce por su nombre de usuario, que Identity mantiene unico
function esLogueado(u: UsuarioResponseDto) {
  return u.userName === auth.userName;
}

function recargar() {
  void usuarioStore.fetchAll();
}

function abrirAlta() {
  editId.value = null;
  mostrarFormulario.value = true;
}

function abrirEdicion(id: string) {
  editId.value = id;
  mostrarFormulario.value = true;
}

function cerrarFormulario() {
  mostrarFormulario.value = false;
  recargar();
}

function abrirCambioPassword(u: UsuarioResponseDto) {
  usuarioPassword.value = u;
  mostrarCambioPassword.value = true;
}

function confirmarBaja(id: string) {
  accion.value = 'borrar';
  idSeleccionado.value = id;
  confirmando.value = true;
}

function confirmarBloqueo(id: string) {
  accion.value = 'bloquear';
  idSeleccionado.value = id;
  confirmando.value = true;
}

async function ejecutarAccion() {
  try {
    if (idSeleccionado.value !== null) {
      if (accion.value === 'borrar') {
        await usuarioStore.borrar(idSeleccionado.value);
      } else {
        await usuarioStore.bloquear(idSeleccionado.value);
      }
    }
  } catch (e) {
    notificarErrorApi(e, accion.value === 'borrar' ? 'No se pudo eliminar el usuario' : 'No se pudo bloquear el usuario');
  } finally {
    confirmando.value = false;
    recargar();
  }
}

async function desbloquear(id: string) {
  try {
    await usuarioStore.desbloquear(id);
  } catch (e) {
    notificarErrorApi(e, 'No se pudo desbloquear el usuario');
  } finally {
    recargar();
  }
}

onMounted(() => {
  recargar();
});
</script>
