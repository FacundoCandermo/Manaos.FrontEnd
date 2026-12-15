// Espejo de Manaos.Application.Dtos.Identity.User.UsuarioRequestDto
export interface UsuarioRequestDto {
  nombres: string
  apellidos: string
  email: string
  fechaNacimiento: string | null
  // Solo se usa en el alta; en la modificacion la API la ignora
  password: string | null
  roles: string[]
}
