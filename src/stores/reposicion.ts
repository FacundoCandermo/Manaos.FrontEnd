import { defineStore } from 'pinia';
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { isAxiosError } from 'axios';
import { Notify } from 'quasar';
import { api } from 'boot/axios';
import { useAuthStore } from 'stores/auth';
import type { FaltanteReposicionResponseDto } from 'src/models/Reposicion/FaltanteReposicionResponseDto';

// Clave con la que se guarda el intervalo de revision en localStorage
const INTERVALO_KEY = 'intervaloRevision';
const INTERVALO_POR_DEFECTO = 60;
const INTERVALO_MINIMO = 15;

function leerIntervalo(): number {
  const guardado = Number(localStorage.getItem(INTERVALO_KEY));
  if (!guardado) {
    return INTERVALO_POR_DEFECTO;
  }
  return Math.max(guardado, INTERVALO_MINIMO);
}

export const useReposicionStore = defineStore('reposicion', () => {
  const router = useRouter();

  const faltantes = ref<FaltanteReposicionResponseDto[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);
  const sinPrincipal = ref(false);
  const ultimaRevision = ref<Date | null>(null);
  // Ids de producto que ya se avisaron, para no repetir la notificacion en cada revision
  const notificados = ref<number[]>([]);
  // Al crear el store se lee lo guardado: asi el intervalo sobrevive a un F5
  const intervalo = ref(leerIntervalo());

  let timer: ReturnType<typeof setInterval> | null = null;

  /** GET api/Reposicion/Faltantes. La API responde 400 si no hay galpon principal. */
  async function fetchFaltantes() {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.get<FaltanteReposicionResponseDto[]>('/Reposicion/Faltantes');
      faltantes.value = data;
      sinPrincipal.value = false;
    } catch (e) {
      faltantes.value = [];
      if (isAxiosError(e) && e.response?.status === 400) {
        sinPrincipal.value = true;
      } else if (isAxiosError(e)) {
        error.value = e.response
          ? `Error ${e.response.status} al obtener los faltantes`
          : 'No se pudo conectar con la API';
      } else {
        error.value = 'Error inesperado al obtener los faltantes';
      }
    } finally {
      loading.value = false;
      ultimaRevision.value = new Date();
    }
  }

  /** Revision inmediata: trae los faltantes y avisa solo los productos nuevos. */
  async function revisarAhora() {
    if (!useAuthStore().isAuthenticated) {
      return;
    }
    await fetchFaltantes();

    const idsActuales = faltantes.value.map((f) => f.idProducto);
    const nuevos = idsActuales.filter((id) => !notificados.value.includes(id));
    // Los productos que dejaron de faltar salen de la lista de avisados
    notificados.value = notificados.value.filter((id) => idsActuales.includes(id)).concat(nuevos);

    if (nuevos.length > 0) {
      Notify.create({
        type: 'warning',
        timeout: 0,
        position: 'top',
        message: `Stock bajo en el galpón principal: ${nuevos.length} producto(s)`,
        actions: [
          { label: 'Revisar', color: 'white', handler: () => void router.push('/reposicion/alertas') },
          { label: 'Cerrar', color: 'white' },
        ],
      });
    }
  }

  /** Arranca la revision periodica (y hace una primera revision al instante). */
  function iniciarRevision() {
    detenerRevision();
    void revisarAhora();
    timer = setInterval(() => void revisarAhora(), intervalo.value * 1000);
  }

  /** Corta la revision periodica. */
  function detenerRevision() {
    if (timer !== null) {
      clearInterval(timer);
      timer = null;
    }
  }

  /** Guarda el nuevo intervalo (en segundos) y reinicia el timer. */
  function cambiarIntervalo(segundos: number) {
    intervalo.value = Math.max(Math.trunc(segundos), INTERVALO_MINIMO);
    localStorage.setItem(INTERVALO_KEY, String(intervalo.value));
    if (timer !== null) {
      iniciarRevision();
    }
  }

  return {
    faltantes,
    loading,
    error,
    sinPrincipal,
    ultimaRevision,
    notificados,
    intervalo,
    fetchFaltantes,
    revisarAhora,
    iniciarRevision,
    detenerRevision,
    cambiarIntervalo,
  };
});
