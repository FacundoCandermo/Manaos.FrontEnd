<template>
  <q-card style="min-width: 560px; max-width: 90vw">
    <q-card-section>
      <div class="text-h6">Solicitud de reposición (borrador)</div>
      <div class="text-caption text-grey">Revisá los productos antes de confirmar. Nada se guarda hasta confirmar.</div>
    </q-card-section>
    <q-separator />

    <q-card-section>
      <q-form ref="formRef" greedy @submit.prevent="onConfirmar">
        <!-- La fecha se guarda como texto ISO (yyyy-MM-dd), que es lo que espera la API -->
        <q-input
          v-model="form.fecha"
          label="Fecha"
          outlined
          class="q-mb-sm"
          mask="####-##-##"
          hint="aaaa-mm-dd"
          lazy-rules
          :rules="[(v: string) => (!!v && v.length === 10) || 'Ingresa la fecha']"
        >
          <template #append>
            <q-icon name="event" class="cursor-pointer">
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-date v-model="form.fecha" mask="YYYY-MM-DD" minimal />
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>
        <!-- La solicitud generada por la alerta siempre nace Pendiente -->
        <q-input :model-value="'Pendiente'" label="Estado" outlined readonly class="q-mb-sm" />
        <q-input
          v-model="form.observaciones"
          label="Observaciones"
          hint="Opcional"
          type="textarea"
          outlined
          class="q-mb-sm"
          :maxlength="500"
          counter
        />

        <div class="row items-center q-mt-md q-mb-sm">
          <div class="text-subtitle1">Productos</div>
          <q-space />
          <q-btn flat dense color="primary" icon="refresh" label="Recalcular sugerencia" :loading="reposicionStore.loading" @click="recalcular" />
        </div>

        <q-list bordered separator>
          <q-item v-if="renglones.length === 0">
            <q-item-section class="text-grey">No hay productos. Agregá al menos un producto.</q-item-section>
          </q-item>
          <q-item v-for="(renglon, index) in renglones" :key="renglon.idProducto">
            <q-item-section>{{ nombreProducto(renglon.idProducto) }}</q-item-section>
            <q-item-section side style="width: 140px">
              <q-input
                v-model.number="renglon.cantidad"
                type="number"
                dense
                outlined
                label="Cantidad"
                lazy-rules
                :rules="[(v: number) => (Number.isInteger(v) && v >= 1) || 'Entero mayor a 0']"
              />
            </q-item-section>
            <q-item-section side>
              <q-btn dense flat round color="negative" icon="delete" @click="quitarRenglon(index)">
                <q-tooltip>Quitar producto</q-tooltip>
              </q-btn>
            </q-item-section>
          </q-item>
        </q-list>

        <!-- Agregar a mano un producto que no esta en la lista -->
        <q-select
          v-model="productoAAgregar"
          label="Agregar producto"
          outlined
          dense
          class="q-mt-md"
          emit-value
          map-options
          option-value="id"
          option-label="nombre"
          :options="productosDisponibles"
          @update:model-value="agregarProducto"
        />
      </q-form>
    </q-card-section>

    <q-card-actions align="right">
      <q-btn label="Cancelar" flat @click="$emit('close')" />
      <q-btn
        label="Confirmar"
        color="primary"
        :disable="renglones.length === 0"
        :loading="guardando"
        @click="onConfirmar"
      />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import { date, type QForm } from 'quasar';
import { useReposicionStore } from 'stores/reposicion';
import { useProductoStore } from 'stores/producto';
import { useSolicitudReposicionStore } from 'stores/solicitudReposicion';
import { useDetalleSolicitudReposicionStore } from 'stores/detalleSolicitudReposicion';
import type { SolicitudReposicionRequestDto } from 'src/models/SolicitudReposicion/SolicitudReposicionRequestDto';
import type { DetalleSolicitudReposicionRequestDto } from 'src/models/DetalleSolicitudReposicion/DetalleSolicitudReposicionRequestDto';
import { notificarErrorApi, notificarExito } from 'src/utils/notificar';
import { vacioANull } from 'src/utils/vacioANull';

const emit = defineEmits<{ (e: 'close'): void }>();

const router = useRouter();
const reposicionStore = useReposicionStore();
const productoStore = useProductoStore();
const solicitudReposicionStore = useSolicitudReposicionStore();
const detalleSolicitudReposicionStore = useDetalleSolicitudReposicionStore();
const formRef = ref<QForm | null>(null);
const guardando = ref(false);
const productoAAgregar = ref<number | null>(null);

// Cabecera precargada: fecha de hoy y estado Pendiente (0)
const form = ref<SolicitudReposicionRequestDto>({
  fecha: date.formatDate(Date.now(), 'YYYY-MM-DD'),
  estado: 0,
  observaciones: 'Generada por alerta de stock del galpón principal',
});

// Los renglones usan el DTO de la API; la solicitud todavia no existe, asi que va en 0 hasta confirmar
const renglones = ref<DetalleSolicitudReposicionRequestDto[]>([]);

function nombreProducto(idProducto: number) {
  return productoStore.productos.find((p) => p.id === idProducto)?.nombre ?? '';
}

// Solo se ofrecen los productos que todavia no estan en el borrador
const productosDisponibles = computed(() =>
  productoStore.productos.filter((p) => !renglones.value.some((r) => r.idProducto === p.id)),
);

// Un renglon por faltante, con la cantidad sugerida por la API
function armarRenglones() {
  renglones.value = reposicionStore.faltantes.map((f) => ({
    idSolicitudReposicion: 0,
    idProducto: f.idProducto,
    cantidad: f.cantidadSugerida,
  }));
}

async function recalcular() {
  await reposicionStore.fetchFaltantes();
  armarRenglones();
}

function quitarRenglon(index: number) {
  renglones.value.splice(index, 1);
}

function agregarProducto(idProducto: number | null) {
  const producto = productoStore.productos.find((p) => p.id === idProducto);
  if (producto) {
    renglones.value.push({ idSolicitudReposicion: 0, idProducto: producto.id, cantidad: 1 });
  }
  productoAAgregar.value = null;
}

async function onConfirmar() {
  const valido = await formRef.value?.validate();
  if (!valido || renglones.value.length === 0) {
    return;
  }
  guardando.value = true;
  try {
    // Primero la cabecera (devuelve el id) y despues un renglon por producto
    const idSolicitud = await solicitudReposicionStore.create({
      ...form.value,
      observaciones: vacioANull(form.value.observaciones),
    });
    for (const renglon of renglones.value) {
      renglon.idSolicitudReposicion = idSolicitud;
      await detalleSolicitudReposicionStore.create(renglon);
    }
    notificarExito(`Solicitud de reposición ${idSolicitud} creada`);
    emit('close');
    await router.push(`/solicitudes-reposicion/${idSolicitud}/detalle`);
    void reposicionStore.revisarAhora();
  } catch (e) {
    notificarErrorApi(e, 'No se pudo crear la solicitud de reposición');
  } finally {
    guardando.value = false;
  }
}

onMounted(async () => {
  await productoStore.fetchAll();
  armarRenglones();
});
</script>
