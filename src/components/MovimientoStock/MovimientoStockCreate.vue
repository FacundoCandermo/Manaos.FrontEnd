<template>
  <q-card style="min-width: 420px">
    <q-card-section>
      <div class="text-h6">{{ editId ? 'Editar movimiento' : 'Nuevo movimiento' }}</div>
    </q-card-section>
    <q-separator />

    <q-card-section>
      <q-form ref="formRef" greedy @submit.prevent="onSubmit">
        <q-select
          v-model="form.idProducto"
          label="Producto"
          outlined
          class="q-mb-sm"
          emit-value
          map-options
          option-value="id"
          option-label="nombre"
          :options="productoStore.productos"
          lazy-rules
          :rules="[(v: number) => !!v || 'Selecciona un producto']"
        />
        <q-select
          v-model="form.idBodega"
          label="Bodega"
          outlined
          class="q-mb-sm"
          emit-value
          map-options
          option-value="id"
          option-label="nombre"
          :options="bodegaStore.bodegas"
          lazy-rules
          :rules="[(v: number) => !!v || 'Selecciona una bodega']"
        />
        <q-select
          v-model="form.tipo"
          label="Tipo"
          outlined
          class="q-mb-sm"
          emit-value
          map-options
          option-value="value"
          option-label="label"
          :options="TipoMovimientoStockOptions"
          :hint="efectoTipo"
          lazy-rules
          :rules="[(v: number) => v !== null || 'Selecciona un tipo']"
        />
        <q-select
          v-if="esTransferencia"
          v-model="form.idBodegaDestino"
          label="Bodega destino"
          outlined
          class="q-mb-sm"
          emit-value
          map-options
          option-value="id"
          option-label="nombre"
          :options="bodegaStore.bodegas.filter((b) => b.id !== form.idBodega)"
          lazy-rules
          :rules="[(v: number | null) => !!v || 'Selecciona la bodega destino']"
        />
        <q-input
          v-model.number="form.cantidad"
          label="Cantidad"
          type="number"
          outlined
          class="q-mb-sm"
          lazy-rules
          :rules="[(v: number) => (v !== null && v >= 1) || 'Ingresa una cantidad mayor a 0']"
        />
        <q-input
          v-model="form.fecha"
          label="Fecha"
          mask="####-##-##"
          hint="aaaa-mm-dd"
          outlined
          class="q-mb-sm"
          lazy-rules
          :rules="[(v: string) => !!v || 'Ingresa la fecha']"
        >
          <template #append>
            <q-icon name="event" class="cursor-pointer">
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-date v-model="form.fecha" mask="YYYY-MM-DD">
                  <div class="row items-center justify-end">
                    <q-btn v-close-popup label="Cerrar" color="primary" flat />
                  </div>
                </q-date>
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>
        <q-input
          v-model="form.observaciones"
          label="Observaciones"
          hint="Opcional"
          type="textarea"
          outlined
          class="q-mb-sm"
          :maxlength="300"
          counter
        />
      </q-form>
    </q-card-section>

    <q-card-actions align="right">
      <q-btn label="Cancelar" flat @click="$emit('close')" />
      <q-btn
        :label="editId ? 'Guardar' : 'Crear'"
        color="primary"
        :loading="movimientoStockStore.loading"
        @click="onSubmit"
      />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { date } from 'quasar';
import type { QForm } from 'quasar';
import { useMovimientoStockStore } from 'stores/movimientoStock';
import { useProductoStore } from 'stores/producto';
import { useBodegaStore } from 'stores/bodega';
import { useStockBodegaStore } from 'stores/stockBodega';
import { useReposicionStore } from 'stores/reposicion';
import type { MovimientoStockRequestDto } from 'src/models/MovimientoStock/MovimientoStockRequestDto';
import { TipoMovimientoStockOptions } from 'src/models/Enums';
import { notificarErrorApi } from 'src/utils/notificar';
import { vacioANull } from 'src/utils/vacioANull';

// editId null = alta; con numero = modificacion
const props = defineProps<{ editId: number | null }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const movimientoStockStore = useMovimientoStockStore();
const productoStore = useProductoStore();
const bodegaStore = useBodegaStore();
const stockBodegaStore = useStockBodegaStore();
const reposicionStore = useReposicionStore();
const formRef = ref<QForm | null>(null);

const TRANSFERENCIA = 4;

// Efecto de cada tipo sobre el stock (mismo orden que TipoMovimientoStockOptions)
const efectos: Record<number, string> = {
  0: 'Suma al stock',
  1: 'Resta del stock',
  2: 'Fija el stock en la cantidad indicada',
  3: 'Suma al stock',
  4: 'Pasa de una bodega a otra',
};

// El formulario completa el mismo DTO que viaja a la API
const form = ref<MovimientoStockRequestDto>({
  idProducto: 0,
  idBodega: 0,
  idBodegaDestino: null,
  tipo: 0,
  cantidad: 0,
  fecha: date.formatDate(Date.now(), 'YYYY-MM-DD'),
  observaciones: '',
});

const esTransferencia = computed(() => form.value.tipo === TRANSFERENCIA);
const efectoTipo = computed(() => efectos[form.value.tipo] ?? '');

// Si es modificacion, se traen los datos actuales del movimiento
onMounted(async () => {
  await Promise.all([productoStore.fetchAll(), bodegaStore.fetchAll()]);
  if (props.editId) {
    const movimiento = await movimientoStockStore.fetchById(props.editId);
    if (movimiento) {
      form.value = {
        idProducto: movimiento.idProducto,
        idBodega: movimiento.idBodega,
        idBodegaDestino: movimiento.idBodegaDestino ?? null,
        // el Response devuelve el texto del enum; el Request espera el numero
        tipo: TipoMovimientoStockOptions.find((o) => o.label === movimiento.tipo)?.value ?? 0,
        cantidad: movimiento.cantidad,
        fecha: movimiento.fecha,
        observaciones: movimiento.observaciones ?? '',
      };
    }
  }
});

async function onSubmit() {
  const valido = await formRef.value?.validate();
  if (!valido) {
    return;
  }
  const dto: MovimientoStockRequestDto = {
    ...form.value,
    // la bodega destino solo viaja en las transferencias
    idBodegaDestino: esTransferencia.value ? form.value.idBodegaDestino ?? null : null,
    observaciones: vacioANull(form.value.observaciones),
  };
  try {
    if (props.editId) {
      await movimientoStockStore.update(props.editId, dto);
    } else {
      await movimientoStockStore.create(dto);
    }
    // El movimiento cambio el stock: se recarga y se revisan los faltantes
    await stockBodegaStore.fetchAll();
    void reposicionStore.revisarAhora();
    emit('close');
  } catch (e) {
    notificarErrorApi(e,'No se pudo guardar el movimiento');
  }
}
</script>
