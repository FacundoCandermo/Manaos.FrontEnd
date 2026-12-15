<template>
  <q-card style="min-width: 380px">
    <q-card-section>
      <div class="text-h6">{{ editId ? 'Editar rol' : 'Nuevo rol' }}</div>
    </q-card-section>
    <q-separator />

    <q-card-section>
      <q-form ref="formRef" greedy @submit.prevent="onSubmit">
        <q-input
          v-model="form.nombre"
          label="Nombre"
          outlined
          class="q-mb-sm"
          :maxlength="50"
          counter
          lazy-rules
          :rules="[
            (v: string) => (!!v && v.trim().length > 0) || 'Ingresa el nombre',
            (v: string) => v.trim().length >= 3 || 'El nombre debe tener al menos 3 caracteres',
          ]"
        />
      </q-form>
    </q-card-section>

    <q-card-actions align="right">
      <q-btn label="Cancelar" flat @click="$emit('close')" />
      <q-btn
        :label="editId ? 'Guardar' : 'Crear'"
        color="primary"
        :loading="rolStore.loading"
        @click="onSubmit"
      />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QForm } from 'quasar';
import { useRolStore } from 'stores/rol';
import type { RolRequestDto } from 'src/models/Rol/RolRequestDto';
import { notificarErrorApi } from 'src/utils/notificar';

// editId null = alta; con Guid = modificacion
const props = defineProps<{ editId: string | null }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const rolStore = useRolStore();
const formRef = ref<QForm | null>(null);

const form = ref<RolRequestDto>({
  nombre: '',
});

onMounted(async () => {
  if (props.editId) {
    const rol = await rolStore.fetchById(props.editId);
    if (rol) {
      form.value = { nombre: rol.nombre };
    }
  }
});

async function onSubmit() {
  const valido = await formRef.value?.validate();
  if (!valido) {
    return;
  }
  try {
    if (props.editId) {
      await rolStore.update(props.editId, form.value);
    } else {
      await rolStore.create(form.value);
    }
    emit('close');
  } catch (e) {
    notificarErrorApi(e, 'No se pudo guardar el rol');
  }
}
</script>
