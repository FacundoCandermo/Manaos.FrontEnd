import { defineStore } from 'pinia';
import { ref } from 'vue';
import { isAxiosError } from 'axios';
import { api } from 'boot/axios';
import type { UsuarioResponseDto } from 'src/models/Usuario/UsuarioResponseDto';
import type { UsuarioRequestDto } from 'src/models/Usuario/UsuarioRequestDto';
import type { CambiarPasswordRequestDto } from 'src/models/Usuario/CambiarPasswordRequestDto';
import { notificarExito } from 'src/utils/notificar';

// Los ids de Identity son Guid, por eso viajan como string
export const useUsuarioStore = defineStore('usuario', () => {
  const usuarios = ref<UsuarioResponseDto[]>([]);
  const loading = ref(false);
  const error = ref<string | null>(null);

  /** GET api/Usuarios/All */
  async function fetchAll() {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.get<UsuarioResponseDto[]>('/Usuarios/All');
      usuarios.value = data;
    } catch (e) {
      usuarios.value = [];
      if (isAxiosError(e)) {
        error.value = e.response
          ? `Error ${e.response.status} al obtener los usuarios`
          : 'No se pudo conectar con la API';
      } else {
        error.value = 'Error inesperado al obtener los usuarios';
      }
    } finally {
      loading.value = false;
    }
  }

  /** GET api/Usuarios/ById?Id=... Devuelve el usuario o null si no existe. */
  async function fetchById(id: string): Promise<UsuarioResponseDto | null> {
    loading.value = true;
    try {
      const { data } = await api.get<UsuarioResponseDto>(`/Usuarios/ById?Id=${id}`);
      return data;
    } catch {
      return null;
    } finally {
      loading.value = false;
    }
  }

  /** POST api/Usuarios */
  async function create(usuario: UsuarioRequestDto) {
    loading.value = true;
    try {
      await api.post('/Usuarios', usuario);
      notificarExito('Usuario creado');
    } finally {
      loading.value = false;
    }
  }

  /** PUT api/Usuarios?Id=... */
  async function update(id: string, usuario: UsuarioRequestDto) {
    loading.value = true;
    try {
      await api.put(`/Usuarios?Id=${id}`, usuario);
      notificarExito('Usuario modificado');
    } finally {
      loading.value = false;
    }
  }

  /** DELETE api/Usuarios?Id=... */
  async function borrar(id: string) {
    loading.value = true;
    try {
      await api.delete(`/Usuarios?Id=${id}`);
      notificarExito('Usuario eliminado');
    } finally {
      loading.value = false;
    }
  }

  /** PUT api/Usuarios/CambiarPassword?Id=... */
  async function cambiarPassword(id: string, dto: CambiarPasswordRequestDto) {
    loading.value = true;
    try {
      await api.put(`/Usuarios/CambiarPassword?Id=${id}`, dto);
      notificarExito('Contraseña modificada');
    } finally {
      loading.value = false;
    }
  }

  /** PUT api/Usuarios/Bloquear?Id=... */
  async function bloquear(id: string) {
    loading.value = true;
    try {
      await api.put(`/Usuarios/Bloquear?Id=${id}`);
      notificarExito('Usuario bloqueado');
    } finally {
      loading.value = false;
    }
  }

  /** PUT api/Usuarios/Desbloquear?Id=... */
  async function desbloquear(id: string) {
    loading.value = true;
    try {
      await api.put(`/Usuarios/Desbloquear?Id=${id}`);
      notificarExito('Usuario desbloqueado');
    } finally {
      loading.value = false;
    }
  }

  return {
    usuarios, loading, error,
    fetchAll, fetchById, create, update, borrar, cambiarPassword, bloquear, desbloquear,
  };
});
