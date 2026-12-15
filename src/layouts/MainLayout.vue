<template>
  <q-layout view="lHh Lpr lFf">
    <q-header elevated :class="{ 'fondo-bloqueado': !auth.isAuthenticated }">
      <q-toolbar>
        <q-btn
          v-if="auth.isAuthenticated"
          flat
          dense
          round
          icon="menu"
          aria-label="Menu"
          @click="toggleLeftDrawer"
        />

        <q-toolbar-title>
          Manaos
        </q-toolbar-title>

        <template v-if="auth.isAuthenticated">
          <!-- Campana de alertas: cantidad de faltantes del galpon principal -->
          <q-btn flat round dense icon="notifications" class="q-mr-sm">
            <q-badge v-if="reposicion.faltantes.length > 0" color="red" floating>
              {{ reposicion.faltantes.length }}
            </q-badge>
            <q-tooltip>Alertas de reposición</q-tooltip>
            <q-menu>
              <q-list style="min-width: 300px">
                <q-item-label header>Faltantes del galpón principal</q-item-label>
                <q-item v-if="reposicion.faltantes.length === 0">
                  <q-item-section class="text-grey">No hay faltantes</q-item-section>
                </q-item>
                <q-item v-for="f in reposicion.faltantes" :key="f.idProducto">
                  <q-item-section>
                    <q-item-label>{{ f.nombreProducto }}</q-item-label>
                    <q-item-label caption>Actual {{ f.cantidad }} / mínimo {{ f.stockMinimo }}</q-item-label>
                  </q-item-section>
                  <q-item-section side>Sugerida {{ f.cantidadSugerida }}</q-item-section>
                </q-item>
                <q-separator />
                <q-item>
                  <q-btn
                    v-close-popup
                    flat
                    color="primary"
                    label="Revisar solicitud"
                    class="full-width"
                    to="/reposicion/alertas"
                  />
                </q-item>
              </q-list>
            </q-menu>
          </q-btn>
          <q-icon name="person" class="q-mr-xs" />
          <span class="q-mr-sm">{{ auth.userName }}</span>
          <span class="q-mr-md">
            <q-badge
              v-for="rol in auth.roles"
              :key="rol"
              :color="rol === 'Administrador' ? 'orange' : 'secondary'"
              :label="rol"
              class="q-ml-xs"
            />
          </span>
          <q-btn flat dense label="Salir" icon="logout" @click="onLogout" />
        </template>
      </q-toolbar>
    </q-header>

    <q-drawer
      v-if="auth.isAuthenticated"
      v-model="leftDrawerOpen"
      show-if-above
      bordered
    >
      <q-list>
        <template v-for="grupo in gruposVisibles" :key="grupo.header">
          <q-item-label header>
            {{ grupo.header }}
          </q-item-label>

          <EssentialLink
            v-for="link in grupo.links"
            :key="link.title"
            v-bind="link"
          />
        </template>
      </q-list>
    </q-drawer>

    <q-page-container :class="{ 'fondo-bloqueado': !auth.isAuthenticated }">
      <router-view />
    </q-page-container>

    <LoginModal />
  </q-layout>
</template>

<style scoped>
.fondo-bloqueado {
  filter: blur(4px);
  pointer-events: none;
  user-select: none;
}
</style>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRouter } from 'vue-router';
import EssentialLink, { type EssentialLinkProps } from 'components/EssentialLink.vue';
import LoginModal from 'components/Auth/LoginModal.vue';
import { useAuthStore } from 'stores/auth';
import { useReposicionStore } from 'stores/reposicion';

const auth = useAuthStore();
const reposicion = useReposicionStore();
const router = useRouter();

async function onLogout() {
  reposicion.detenerRevision();
  auth.logout();
  await router.push('/');
}

// La revision periodica de faltantes corre solo mientras hay sesion
onMounted(() => {
  if (auth.isAuthenticated) {
    reposicion.iniciarRevision();
  }
});

watch(
  () => auth.isAuthenticated,
  (conSesion) => {
    if (conSesion) {
      reposicion.iniciarRevision();
    } else {
      reposicion.detenerRevision();
    }
  },
);

onUnmounted(() => {
  reposicion.detenerRevision();
});

const gruposMenu: { header: string; links: EssentialLinkProps[] }[] = [
  {
    header: 'Catálogo',
    links: [
      { title: 'Categorías', caption: 'Categorías de producto', icon: 'category', link: '/categorias' },
      { title: 'Productos', caption: 'Listado de productos', icon: 'inventory_2', link: '/productos' },
    ],
  },
  {
    header: 'Inventario',
    links: [
      { title: 'Bodegas', caption: 'Depósitos y galpones', icon: 'warehouse', link: '/bodegas' },
      { title: 'Stock por bodega', caption: 'Cantidad por producto y bodega', icon: 'inventory', link: '/stock' },
      { title: 'Movimientos de stock', caption: 'Ingresos, ventas y ajustes', icon: 'swap_horiz', link: '/movimientos-stock' },
      { title: 'Solicitudes de reposición', caption: 'Pedidos de reposición', icon: 'assignment', link: '/solicitudes-reposicion' },
    ],
  },
  {
    header: 'Compras',
    links: [
      { title: 'Proveedores', caption: 'Listado de proveedores', icon: 'local_shipping', link: '/proveedores' },
      { title: 'Órdenes de compra', caption: 'Compras a proveedores', icon: 'shopping_cart', link: '/ordenes-compra' },
    ],
  },
  {
    header: 'Ventas',
    links: [
      { title: 'Clientes', caption: 'Listado de clientes', icon: 'people', link: '/clientes' },
      { title: 'Pedidos', caption: 'Pedidos de clientes', icon: 'receipt_long', link: '/pedidos' },
    ],
  },
  {
    header: 'Reposición',
    links: [
      { title: 'Alertas', caption: 'Faltantes del galpón principal', icon: 'notifications', link: '/reposicion/alertas' },
      { title: 'Parámetros', caption: 'Galpón principal y stock mínimo/máximo', icon: 'tune', link: '/reposicion/parametros' },
    ],
  },
];

// Solo para administradores
const grupoSeguridad: { header: string; links: EssentialLinkProps[] } = {
  header: 'Seguridad',
  links: [
    { title: 'Usuarios', caption: 'Alta, baja y roles de usuarios', icon: 'manage_accounts', link: '/usuarios' },
    { title: 'Roles', caption: 'Roles del sistema', icon: 'admin_panel_settings', link: '/roles' },
  ],
};

const gruposVisibles = computed(() =>
  auth.esAdministrador ? [...gruposMenu, grupoSeguridad] : gruposMenu,
);

const leftDrawerOpen = ref(false);

function toggleLeftDrawer () {
  leftDrawerOpen.value = !leftDrawerOpen.value;
}
</script>
