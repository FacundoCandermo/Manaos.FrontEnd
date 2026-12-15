import { defineStore } from 'pinia';
import { ref } from 'vue';
import { isAxiosError } from 'axios';
import { api } from 'boot/axios';
import type { RolResponseDto } from 'src/models/Rol/RolResponseDto';
import type { RolRequestDto } from 'src/models/Rol/RolRequestDto';
import { notificarExito } from 'src/utils/notificar';

// Los ids de Identity son Guid, por eso viajan como string
export const useRolStore = defineStore('rol', () => {
  const roles = ref<RolResponseDto[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  /** GET api/Roles/All */
  async function fetchAll() {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.get<RolResponseDto[]>('/Roles/All');
      roles.value = data;
    } catch (e) {
      roles.value = [];
      if (isAxiosError(e)) {
        error.value = e.response
          ? `Error ${e.response.status} al obtener los roles`
          : 'No se pudo conectar con la API';
      } else {
        error.value = 'Error inesperado al obtener los roles';
      }
    } finally {
      loading.value = false;
    }
  }

  /** GET api/Roles/ById?Id=... Devuelve el rol o null si no existe. */
  async function fetchById(id: string): Promise<RolResponseDto | null> {
    loading.value = true;
    try {
      const { data } = await api.get<RolResponseDto>(`/Roles/ById?Id=${id}`);
      return data;
    } catch {
      return null;
    } finally {
      loading.value = false;
    }
  }

  /** POST api/Roles */
  async function create(rol: RolRequestDto) {
    loading.value = true;
    try {
      await api.post('/Roles', rol);
      notificarExito('Rol creado');
    } finally {
      loading.value = false;
    }
  }

  /** PUT api/Roles?Id=... */
  async function update(id: string, rol: RolRequestDto) {
    loading.value = true;
    try {
      await api.put(`/Roles?Id=${id}`, rol);
      notificarExito('Rol modificado');
    } finally {
      loading.value = false;
    }
  }

  /** DELETE api/Roles?Id=... */
  async function borrar(id: string) {
    loading.value = true;
    try {
      await api.delete(`/Roles?Id=${id}`);
      notificarExito('Rol eliminado');
    } finally {
      loading.value = false;
    }
  }

  return { roles, loading, error, fetchAll, fetchById, create, update, borrar };
});
