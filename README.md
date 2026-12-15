# ManaosApp (manaos-frontend)

Gestión de stock y operaciones - Manaos

## Cómo ejecutar

### Instalar las dependencias
```bash
npm install
```

### Iniciar la app en modo desarrollo (hot-reload, reporte de errores, etc.)
```bash
quasar dev
```

La app necesita la API de Manaos ([Manaos.WebApi](https://github.com/FacundoCandermo/Manaos.WebApi)) corriendo en `https://localhost:5001` (ver `src/boot/axios.ts`).

### Usuarios y roles

Al iniciar, la API crea el usuario administrador:

- Email: `admin@manaos.com`
- Contraseña: `Admin123!`

Con ese usuario aparece en el menú lateral el grupo **Seguridad**, con:

- **Usuarios** (`/usuarios`): alta, edición, roles, cambio de contraseña, bloqueo y baja de usuarios.
- **Roles** (`/roles`): alta, edición y baja de roles.

Estas páginas solo las ven los usuarios con rol **Administrador**. Los usuarios **Operador** usan el resto de la App. Al lado del nombre del usuario, en la barra superior, se muestra su rol.

### Lint de los archivos
```bash
npm run lint
```

### Formatear los archivos
```bash
npm run format
```

### Compilar la app para producción
```bash
quasar build
```

### Personalizar la configuración
Ver [Configuring quasar.config.js](https://v2.quasar.dev/quasar-cli-vite/quasar-config-js).
