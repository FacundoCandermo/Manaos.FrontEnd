<template>
  <q-card style="min-width: 400px">
    <q-card-section>
      <div class="text-h6">Cambiar contraseña</div>
      <div class="text-caption text-grey">{{ nombre }}</div>
    </q-card-section>
    <q-separator />

    <q-card-section>
      <q-form ref="formRef" greedy @submit.prevent="onSubmit">
        <q-input
          v-model="password"
          label="Nueva contraseña"
          :type="verPassword ? 'text' : 'password'"
          outlined
          class="q-mb-sm"
          lazy-rules
          :rules="reglasPassword"
        >
          <template #append>
            <q-icon
              :name="verPassword ? 'visibility_off' : 'visibility'"
              class="cursor-pointer"
              @click="verPassword = !verPassword"
            />
          </template>
        </q-input>
        <q-input
          v-model="repetirPassword"
          label="Repetir contraseña"
          :type="verPassword ? 'text' : 'password'"
          outlined
          class="q-mb-sm"
          lazy-rules
          :rules="[(v: string) => v === password || 'Las contraseñas no coinciden']"
        />
      </q-form>
    </q-card-section>

    <q-card-actions align="right">
      <q-btn label="Cancelar" flat @click="$emit('close')" />
      <q-btn label="Guardar" color="primary" :loading="usuarioStore.loading" @click="onSubmit" />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { ref } from 'vue';
import type { QForm } from 'quasar';
import { useUsuarioStore } from 'stores/usuario';
import { notificarErrorApi } from 'src/utils/notificar';
import { reglasPassword } from 'src/utils/reglasPassword';

const props = defineProps<{ usuarioId: string; nombre: string }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const usuarioStore = useUsuarioStore();
const formRef = ref<QForm | null>(null);
const password = ref('');
const repetirPassword = ref('');
const verPassword = ref(false);

async function onSubmit() {
  const valido = await formRef.value?.validate();
  if (!valido) {
    return;
  }
  try {
    await usuarioStore.cambiarPassword(props.usuarioId, { passwordNueva: password.value });
    emit('close');
  } catch (e) {
    notificarErrorApi(e, 'No se pudo cambiar la contraseña');
  }
}
</script>
