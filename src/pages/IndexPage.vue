<template>
  <q-page class="flex flex-center">
    <q-card class="q-pa-md text-center" style="width: 420px; max-width: 90vw">
      <q-card-section>
        <q-icon name="warehouse" size="64px" color="primary" />
        <div class="text-h5 q-mt-sm">Manaos</div>
      </q-card-section>

      <!-- Con sesion: saludo y accesos rapidos. Sin sesion: invitacion a ingresar -->
      <q-card-section v-if="auth.isAuthenticated">
        <div class="text-subtitle1 q-mb-md">Hola, {{ auth.userName }}</div>
        <div class="text-caption text-grey q-mb-sm">Usá el menú para navegar por las secciones</div>
      </q-card-section>

      <!-- Con sesion: resumen de faltantes del galpon principal -->
      <q-card-section v-if="auth.isAuthenticated">
        <q-card flat bordered class="q-pa-sm">
          <div class="row items-center">
            <q-icon
              name="notifications"
              size="md"
              :color="reposicion.faltantes.length > 0 ? 'negative' : 'positive'"
            />
            <div class="q-ml-sm text-left">
              <div class="text-subtitle2">Faltantes del galpón principal</div>
              <div class="text-h6">{{ reposicion.faltantes.length }}</div>
            </div>
            <q-space />
            <q-btn flat color="primary" label="Ver alertas" to="/reposicion/alertas" />
          </div>
        </q-card>
      </q-card-section>

      <q-card-section v-else>
        <div class="text-subtitle1">Inicia sesion para gestionar el stock</div>
        <q-btn label="Ingresar" icon="login" color="primary" class="q-mt-md" to="/login" />
      </q-card-section>
    </q-card>
  </q-page>
</template>

<script setup lang="ts">
import { useAuthStore } from 'stores/auth';
import { useReposicionStore } from 'stores/reposicion';

const auth = useAuthStore();
const reposicion = useReposicionStore();
</script>
