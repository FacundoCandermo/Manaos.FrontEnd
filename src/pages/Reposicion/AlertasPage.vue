<template>
  <q-page padding>
    <q-card class="q-pa-md">
      <div class="row items-center q-gutter-sm">
        <div class="text-h6">Alertas de reposición</div>
        <q-space />
        <div v-if="reposicionStore.ultimaRevision" class="text-caption text-grey">
          Última revisión: {{ ultimaRevisionFormateada }}
        </div>
        <q-btn
          unelevated
          color="primary"
          icon="playlist_add"
          label="Preparar solicitud"
          :disable="reposicionStore.faltantes.length === 0"
          @click="mostrarBorrador = true"
        />
        <q-btn flat round icon="refresh" :loading="reposicionStore.loading" @click="recargar">
          <q-tooltip>Actualizar</q-tooltip>
        </q-btn>
      </div>

      <q-banner v-if="reposicionStore.sinPrincipal" class="bg-warning q-mt-md" rounded>
        No hay un galpón principal configurado.
        <template #action>
          <q-btn flat label="Configurar" to="/reposicion/parametros" />
        </template>
      </q-banner>

      <q-card-section>
        <q-table
          :rows="reposicionStore.faltantes"
          :columns="columns"
          row-key="idProducto"
          :loading="reposicionStore.loading"
          :rows-per-page-options="[10, 20, 50, 0]"
          no-data-label="No hay faltantes en el galpón principal"
          loading-label="Cargando faltantes..."
        />
      </q-card-section>

      <q-banner v-if="reposicionStore.error" class="bg-negative text-white" rounded>
        {{ reposicionStore.error }}
      </q-banner>
    </q-card>

    <!-- El borrador se arma en el frontend y solo se guarda al confirmar -->
    <q-dialog v-model="mostrarBorrador">
      <SolicitudBorrador @close="mostrarBorrador = false" />
    </q-dialog>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { date, type QTableColumn } from 'quasar';
import { useReposicionStore } from 'stores/reposicion';
import type { FaltanteReposicionResponseDto } from 'src/models/Reposicion/FaltanteReposicionResponseDto';
import SolicitudBorrador from 'src/components/Reposicion/SolicitudBorrador.vue';

const reposicionStore = useReposicionStore();
const mostrarBorrador = ref(false);

const columns: QTableColumn<FaltanteReposicionResponseDto>[] = [
  { name: 'producto', label: 'Producto', field: 'nombreProducto', align: 'left', sortable: true },
  { name: 'cantidad', label: 'Actual', field: 'cantidad', align: 'right', sortable: true },
  { name: 'stockMinimo', label: 'Mínimo', field: 'stockMinimo', align: 'right', sortable: true },
  { name: 'stockMaximo', label: 'Máximo', field: 'stockMaximo', align: 'right', sortable: true },
  { name: 'cantidadPendiente', label: 'Pendiente', field: 'cantidadPendiente', align: 'right', sortable: true },
  { name: 'cantidadSugerida', label: 'Sugerida', field: 'cantidadSugerida', align: 'right', sortable: true },
];

const ultimaRevisionFormateada = computed(() =>
  reposicionStore.ultimaRevision ? date.formatDate(reposicionStore.ultimaRevision, 'DD/MM/YYYY HH:mm:ss') : '',
);

function recargar() {
  void reposicionStore.revisarAhora();
}

onMounted(() => {
  recargar();
});
</script>
