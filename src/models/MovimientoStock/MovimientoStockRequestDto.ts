// Espejo de Manaos.Application.Dtos.MovimientoStock.MovimientoStockRequestDto
export interface MovimientoStockRequestDto {
  idProducto: number
  idBodega: number
  idBodegaDestino?: number | null
  tipo: number
  cantidad: number
  fecha: string
  observaciones?: string | null
}
