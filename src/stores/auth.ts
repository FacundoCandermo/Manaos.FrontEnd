import { defineStore } from 'pinia';
import { computed, ref } from 'vue';
import { isAxiosError } from 'axios';
import { api } from 'boot/axios';
import type { LoginUserRequestDto } from 'src/models/Auth/LoginUserRequestDto';
import type { LoginUserResponseDto } from 'src/models/Auth/LoginUserResponseDto';

// Claves con las que se guarda la sesion en localStorage
const TOKEN_KEY = 'token';
const USER_KEY = 'userName';
const ROLES_KEY = 'roles';

// Lee los roles guardados (JSON); si no hay o estan mal, lista vacia
function leerRoles(): string[] {
  try {
    const guardado: unknown = JSON.parse(localStorage.getItem(ROLES_KEY) ?? '[]');
    return Array.isArray(guardado) ? guardado.filter((r): r is string => typeof r === 'string') : [];
  } catch {
    return [];
  }
}

export const useAuthStore = defineStore('auth', () => {
  // Al crear el store se lee lo guardado: asi la sesion sobrevive a un F5
  const token = ref<string | null>(localStorage.getItem(TOKEN_KEY));
  const userName = ref<string | null>(localStorage.getItem(USER_KEY));
  const roles = ref<string[]>(leerRoles());
  const loading = ref(false);
  const error = ref<string | null>(null);

  const isAuthenticated = computed(() => token.value !== null);
  const esAdministrador = computed(() => roles.value.includes('Administrador'));

  /** POST api/Auth/login. Devuelve true si el login fue exitoso. */
  async function login(credenciales: LoginUserRequestDto): Promise<boolean> {
    loading.value = true;
    error.value = null;
    try {
      const { data } = await api.post<LoginUserResponseDto>('/Auth/login', credenciales);
      token.value = data.token;
      userName.value = data.userName;
      roles.value = data.roles ?? [];
      localStorage.setItem(TOKEN_KEY, data.token ?? '');
      localStorage.setItem(USER_KEY, data.userName ?? '');
      localStorage.setItem(ROLES_KEY, JSON.stringify(roles.value));
      return true;
    } catch (e) {
      // La API responde 400 con { login: false, errores: [...] } si las credenciales son incorrectas
      if (isAxiosError<LoginUserResponseDto>(e) && e.response?.data?.errores?.length) {
        error.value = e.response.data.errores.join(' ');
      } else {
        error.value = 'No se pudo iniciar sesion';
      }
      return false;
    } finally {
      loading.value = false;
    }
  }

  /** Borra la sesion en memoria y en localStorage. */
  function logout() {
    token.value = null;
    userName.value = null;
    roles.value = [];
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    localStorage.removeItem(ROLES_KEY);
  }

  return { token, userName, roles, loading, error, isAuthenticated, esAdministrador, login, logout };
});
