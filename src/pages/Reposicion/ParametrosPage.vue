<template>
  <q-page padding>
    <!-- Galpon principal: la API desmarca las demas bodegas al marcar una -->
    <q-card class="q-pa-md q-mb-md">
      <div class="text-h6">Galpón principal</div>
      <q-card-section>
        <q-select
          :model-value="idPrincipal"
          outlined
          emit-value
          map-options
          option-value="id"
          option-label="nombre"
          label="Bodega principal"
          :options="bodegaStore.bodegas"
          :loading="bodegaStore.loading"
          style="max-width: 360px"
          @update:model-value="cambiarPrincipal"
        />
      </q-card-section>
    </q-card>

    <q-card class="q-pa-md q-mb-md">
      <div class="row items-center q-gutter-sm">
        <div class="text-h6">Stock del galpón principal</div>
        <q-space />
        <q-btn flat round icon="refresh" :loading="stockBodegaStore.loading" @click="recargar">
          <q-tooltip>Actualizar</q-tooltip>
        </q-btn>
      </div>

      <q-card-section>
        <q-table
          :rows="stockPrincipal"
          :columns="columns"
          row-key="id"
          :loading="stockBodegaStore.loading"
          :rows-per-page-options="[10, 20, 50, 0]"
          no-data-label="No hay stock en el galpón principal"
          loading-label="Cargando stock..."
        >
          <!-- Minimo y maximo se editan al vuelo desde la propia celda -->
          <template #body-cell-stockMinimo="props">
            <q-td class="text-right cursor-pointer">
              {{ props.row.stockMinimo }}
              <q-popup-edit
                v-slot="scope"
                :model-value="props.row.stockMinimo"
                buttons
                label-set="Guardar"
                label-cancel="Cancelar"
                :validate="(v: number) => Number.isInteger(v) && v >= 0 && v <= props.row.stockMaximo"
                @save="(valor: number) => guardar(props.row, valor, props.row.stockMaximo)"
              >
                <q-input
                  v-model.number="scope.value"
                  type="number"
                  dense
                  autofocus
                  hint="Entero ≥ 0 y ≤ máximo"
                  @keyup.enter="scope.set"
                />
              </q-popup-edit>
            </q-td>
          </template>

          <template #body-cell-stockMaximo="props">
            <q-td class="text-right cursor-pointer">
              {{ props.row.stockMaximo }}
              <q-popup-edit
                v-slot="scope"
                :model-value="props.row.stockMaximo"
                buttons
                label-set="Guardar"
                label-cancel="Cancelar"
                :validate="(v: number) => Number.isInteger(v) && v >= 0 && v >= props.row.stockMinimo"
                @save="(valor: number) => guardar(props.row, props.row.stockMinimo, valor)"
              >
                <q-input
                  v-model.number="scope.value"
                  type="number"
                  dense
                  autofocus
                  hint="Entero ≥ mínimo"
                  @keyup.enter="scope.set"
                />
              </q-popup-edit>
            </q-td>
          </template>
        </q-table>
      </q-card-section>
    </q-card>

    <q-card class="q-pa-md">
      <div class="text-h6">Intervalo de revisión</div>
      <q-card-section class="row items-start q-gutter-sm">
        <q-input
          v-model.number="intervalo"
          type="number"
          outlined
          dense
          label="Segundos"
          style="width: 160px"
          :rules="[(v: number) => (Number.isInteger(v) && v >= 15) || 'Mínimo 15 segundos']"
        />
        <q-btn color="primary" label="Guardar" :disable="!intervaloValido" @click="guardarIntervalo" />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import type { QTableColumn } from 'quasar';
import { useBodegaStore } from 'stores/bodega';
import { useStockBodegaStore } from 'stores/stockBodega';
import { useProductoStore } from 'stores/producto';
import { useReposicionStore } from 'stores/reposicion';
import type { StockBodegaResponseDto } from 'src/models/StockBodega/StockBodegaResponseDto';
import { notificarErrorApi, notificarExito } from 'src/utils/notificar';

const bodegaStore = useBodegaStore();
const stockBodegaStore = useStockBodegaStore();
const productoStore = useProductoStore();
const reposicionStore = useReposicionStore();

const intervalo = ref(reposicionStore.intervalo);
const intervaloValido = computed(() => Number.isInteger(intervalo.value) && intervalo.value >= 15);

const idPrincipal = computed(() => bodegaStore.bodegas.find((b) => b.esPrincipal)?.id ?? null);

// Solo el stock de la bodega marcada como principal
const stockPrincipal = computed(() =>
  stockBodegaStore.stocksBodega.filter((s) => s.idBodega === idPrincipal.value),
);

const columns: QTableColumn<StockBodegaResponseDto>[] = [
  {
    name: 'producto',
    label: 'Producto',
    field: 'idProducto',
    align: 'left',
    sortable: false,
    format: (val: number) => productoStore.productos.find((p) => p.id === val)?.nombre ?? '',
  },
  { name: 'cantidad', label: 'Cantidad', field: 'cantidad', align: 'right', sortable: true },
  { name: 'stockMinimo', label: 'Mínimo', field: 'stockMinimo', align: 'right', sortable: true },
  { name: 'stockMaximo', label: 'Máximo', field: 'stockMaximo', align: 'right', sortable: true },
];

function recargar() {
  void bodegaStore.fetchAll();
  void stockBodegaStore.fetchAll();
  void productoStore.fetchAll();
}

async function cambiarPrincipal(id: number | null) {
  const bodega = bodegaStore.bodegas.find((b) => b.id === id);
  if (!bodega) {
    return;
  }
  try {
    await bodegaStore.update(bodega.id, {
      nombre: bodega.nombre,
      direccion: bodega.direccion ?? '',
      esPrincipal: true,
    });
    void reposicionStore.revisarAhora();
  } catch (e) {
    notificarErrorApi(e,'No se pudo cambiar el galpón principal');
  } finally {
    recargar();
  }
}

// Se manda el DTO completo: la API reemplaza todos los campos
async function guardar(row: StockBodegaResponseDto, stockMinimo: number, stockMaximo: number) {
  try {
    await stockBodegaStore.update(row.id, {
      idProducto: row.idProducto,
      idBodega: row.idBodega,
      cantidad: row.cantidad,
      stockMinimo,
      stockMaximo,
    });
    void reposicionStore.revisarAhora();
  } catch (e) {
    notificarErrorApi(e,'No se pudo guardar el stock');
  } finally {
    recargar();
  }
}

function guardarIntervalo() {
  reposicionStore.cambiarIntervalo(intervalo.value);
  notificarExito(`Intervalo de revisión: ${reposicionStore.intervalo} segundos`);
}

onMounted(() => {
  recargar();
});
</script>
