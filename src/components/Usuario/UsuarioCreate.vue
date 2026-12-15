<template>
  <q-card style="min-width: 460px">
    <q-card-section>
      <div class="text-h6">{{ editId ? 'Editar usuario' : 'Nuevo usuario' }}</div>
    </q-card-section>
    <q-separator />

    <q-card-section>
      <q-form ref="formRef" greedy @submit.prevent="onSubmit">
        <q-input
          v-model="form.nombres"
          label="Nombres"
          outlined
          class="q-mb-sm"
          :maxlength="100"
          lazy-rules
          :rules="[(v: string) => (!!v && v.trim().length > 0) || 'Ingresa los nombres']"
        />
        <q-input
          v-model="form.apellidos"
          label="Apellidos"
          outlined
          class="q-mb-sm"
          :maxlength="100"
          lazy-rules
          :rules="[(v: string) => (!!v && v.trim().length > 0) || 'Ingresa los apellidos']"
        />
        <q-input
          v-model="form.email"
          label="Email"
          type="email"
          outlined
          class="q-mb-sm"
          lazy-rules
          :rules="[
            (v: string) => (!!v && v.trim().length > 0) || 'Ingresa el email',
            (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) || 'El email no es válido',
          ]"
        />
        <q-input
          v-model="fecha"
          label="Fecha de nacimiento"
          mask="####-##-##"
          hint="Opcional (aaaa-mm-dd)"
          outlined
          class="q-mb-sm"
        >
          <template #append>
            <q-icon name="event" class="cursor-pointer">
              <q-popup-proxy cover transition-show="scale" transition-hide="scale">
                <q-date v-model="fecha" mask="YYYY-MM-DD">
                  <div class="row items-center justify-end">
                    <q-btn v-close-popup label="Cerrar" color="primary" flat />
                  </div>
                </q-date>
              </q-popup-proxy>
            </q-icon>
          </template>
        </q-input>

        <!-- La contraseña solo se carga en el alta; despues se cambia con su propio dialogo -->
        <template v-if="!editId">
          <q-input
            v-model="password"
            label="Contraseña"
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
        </template>

        <q-select
          v-model="form.roles"
          label="Roles"
          outlined
          class="q-mb-sm"
          multiple
          use-chips
          emit-value
          map-options
          option-value="nombre"
          option-label="nombre"
          :options="rolStore.roles"
          lazy-rules
          :rules="[(v: string[]) => (!!v && v.length > 0) || 'Selecciona al menos un rol']"
        />
      </q-form>
    </q-card-section>

    <q-card-actions align="right">
      <q-btn label="Cancelar" flat @click="$emit('close')" />
      <q-btn
        :label="editId ? 'Guardar' : 'Crear'"
        color="primary"
        :loading="usuarioStore.loading"
        @click="onSubmit"
      />
    </q-card-actions>
  </q-card>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue';
import type { QForm } from 'quasar';
import { useUsuarioStore } from 'stores/usuario';
import { useRolStore } from 'stores/rol';
import type { UsuarioRequestDto } from 'src/models/Usuario/UsuarioRequestDto';
import { notificarErrorApi } from 'src/utils/notificar';
import { vacioANull } from 'src/utils/vacioANull';
import { reglasPassword } from 'src/utils/reglasPassword';

// editId null = alta; con Guid = modificacion
const props = defineProps<{ editId: string | null }>();
const emit = defineEmits<{ (e: 'close'): void }>();

const usuarioStore = useUsuarioStore();
const rolStore = useRolStore();
const formRef = ref<QForm | null>(null);

const form = ref<UsuarioRequestDto>({
  nombres: '',
  apellidos: '',
  email: '',
  fechaNacimiento: null,
  password: null,
  roles: [],
});
const fecha = ref('');
const password = ref('');
const repetirPassword = ref('');
const verPassword = ref(false);

onMounted(async () => {
  await rolStore.fetchAll();
  if (props.editId) {
    const usuario = await usuarioStore.fetchById(props.editId);
    if (usuario) {
      form.value = {
        nombres: usuario.nombres,
        apellidos: usuario.apellidos,
        email: usuario.email,
        fechaNacimiento: usuario.fechaNacimiento,
        password: null,
        roles: [...usuario.roles],
      };
      fecha.value = usuario.fechaNacimiento ?? '';
    }
  }
});

async function onSubmit() {
  const valido = await formRef.value?.validate();
  if (!valido) {
    return;
  }
  const dto: UsuarioRequestDto = {
    ...form.value,
    fechaNacimiento: vacioANull(fecha.value),
    password: props.editId ? null : password.value,
  };
  try {
    if (props.editId) {
      await usuarioStore.update(props.editId, dto);
    } else {
      await usuarioStore.create(dto);
    }
    emit('close');
  } catch (e) {
    notificarErrorApi(e, 'No se pudo guardar el usuario');
  }
}
</script>
