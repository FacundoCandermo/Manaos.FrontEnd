<template>
  <q-page padding>
    <q-card class="q-pa-md">
      <div class="row items-center q-gutter-sm">
        <div class="text-h6">Roles</div>
        <q-space />
        <q-input v-model="filtro" dense outlined placeholder="Buscar" debounce="300" style="width: 220px">
          <template #append>
            <q-icon v-if="filtro === ''" name="search" />
            <q-icon v-else name="close" class="cursor-pointer" @click="filtro = ''" />
          </template>
        </q-input>
        <q-btn round unelevated color="primary" icon="add" @click="abrirAlta">
          <q-tooltip>Nuevo rol</q-tooltip>
        </q-btn>
        <q-btn flat round icon="refresh" :loading="rolStore.loading" @click="recargar">
          <q-tooltip>Actualizar</q-tooltip>
        </q-btn>
      </div>

      <q-card-section>
        <q-table
          :rows="rolStore.roles"
          :columns="columns"
          row-key="id"
          :filter="filtro"
          :loading="rolStore.loading"
          :rows-per-page-options="[10, 20, 50, 0]"
          no-data-label="No hay roles para mostrar"
          loading-label="Cargando roles..."
        >
          <!-- El rol Administrador no se puede editar ni eliminar; el span deja ver el tooltip con el boton deshabilitado -->
          <template #body-cell-acciones="props">
            <q-td class="text-right">
              <span class="inline-block">
                <q-btn
                  dense
                  flat
                  color="primary"
                  icon="edit"
                  :disable="esAdministrador(props.row)"
                  @click="abrirEdicion(props.row.id)"
                />
                <q-tooltip>{{ esAdministrador(props.row) ? 'El rol Administrador no se puede modificar' : 'Editar' }}</q-tooltip>
              </span>
              <span class="inline-block">
                <q-btn
                  dense
                  flat
                  color="negative"
                  icon="delete"
                  :disable="esAdministrador(props.row)"
                  @click="confirmarBaja(props.row.id)"
                />
                <q-tooltip>{{ esAdministrador(props.row) ? 'El rol Administrador no se puede eliminar' : 'Eliminar' }}</q-tooltip>
              </span>
            </q-td>
          </template>
        </q-table>
      </q-card-section>

      <q-banner v-if="rolStore.error" class="bg-negative text-white" rounded>
        {{ rolStore.error }}
      </q-banner>
    </q-card>

    <q-dialog v-model="mostrarFormulario">
      <RolCreate :edit-id="editId" @close="cerrarFormulario" />
    </q-dialog>

    <q-dialog v-model="confirmandoBaja">
      <q-card>
        <q-card-section class="row items-center">
          <q-icon name="warning" color="warning" size="sm" class="q-mr-sm" />
          <span class="text-h6">Confirmar</span>
        </q-card-section>
        <q-card-section>Se va a eliminar el rol. Esta accion no se puede deshacer.</q-card-section>
        <q-card-actions align="right">
          <q-btn flat label="Cancelar" v-close-popup />
          <q-btn flat label="Eliminar" color="negative" @click="eliminar" />
        </q-card-actions>
      </q-card>
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { useRolStore } from 'stores/rol';
import type { RolResponseDto } from 'src/models/Rol/RolResponseDto';
import RolCreate from 'src/components/Rol/RolCreate.vue';
import { notificarErrorApi } from 'src/utils/notificar';

const rolStore = useRolStore();

const filtro = ref('');
const mostrarFormulario = ref(false);
const editId = ref<string | null>(null);
const confirmandoBaja = ref(false);
const idABorrar = ref<string | null>(null);

const columns: QTableColumn<RolResponseDto>[] = [
  { name: 'nombre', label: 'Nombre', field: 'nombre', align: 'left', sortable: true },
  { name: 'cantidadUsuarios', label: 'Cantidad de usuarios', field: 'cantidadUsuarios', align: 'left', sortable: true },
  { name: 'acciones', label: 'Acciones', field: 'id', align: 'right', sortable: false },
];

function esAdministrador(rol: RolResponseDto) {
  return rol.nombre === 'Administrador';
}

function recargar() {
  void rolStore.fetchAll();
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

function confirmarBaja(id: string) {
  idABorrar.value = id;
  confirmandoBaja.value = true;
}

async function eliminar() {
  try {
    if (idABorrar.value !== null) {
      await rolStore.borrar(idABorrar.value);
    }
  } catch (e) {
    notificarErrorApi(e, 'No se pudo eliminar el rol. Verificá que no tenga usuarios asignados.');
  } finally {
    confirmandoBaja.value = false;
    recargar();
  }
}

onMounted(() => {
  recargar();
});
</script>
