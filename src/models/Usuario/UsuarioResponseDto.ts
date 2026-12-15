// Espejo de Manaos.Application.Dtos.Identity.User.UsuarioResponseDto
export interface UsuarioResponseDto {
  id: string
  nombres: string
  apellidos: string
  email: string
  userName: string
  fechaNacimiento: string | null
  roles: string[]
  bloqueado: boolean
}
