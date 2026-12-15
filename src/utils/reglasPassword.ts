// Mismas reglas de contraseña que exige Identity en la API
export const reglasPassword = [
  (v: string) => !!v || 'Ingresa la contraseña',
  (v: string) => v.length >= 8 || 'Debe tener al menos 8 caracteres',
  (v: string) => /[A-Z]/.test(v) || 'Debe tener al menos una mayúscula',
  (v: string) => /[a-z]/.test(v) || 'Debe tener al menos una minúscula',
  (v: string) => /\d/.test(v) || 'Debe tener al menos un número',
  (v: string) => /[^a-zA-Z0-9]/.test(v) || 'Debe tener al menos un símbolo',
];
