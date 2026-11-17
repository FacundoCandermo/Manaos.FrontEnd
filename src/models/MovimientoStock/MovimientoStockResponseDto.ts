// Espejo de Manaos.Application.Dtos.MovimientoStock.MovimientoStockResponseDto
export interface MovimientoStockResponseDto {
  id: number
  idProducto: number
  idBodega: number
  idBodegaDestino?: number | null
  tipo: string
  cantidad: number
  fecha: string
  observaciones?: string
}
