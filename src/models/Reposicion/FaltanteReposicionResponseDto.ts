// Espejo de Manaos.Application.Dtos.Reposicion.FaltanteReposicionResponseDto
export interface FaltanteReposicionResponseDto {
  idProducto: number
  nombreProducto: string
  idBodega: number
  nombreBodega: string
  cantidad: number
  stockMinimo: number
  stockMaximo: number
  cantidadPendiente: number
  cantidadSugerida: number
}
