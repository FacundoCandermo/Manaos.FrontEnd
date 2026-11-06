// Los campos opcionales vacios o con solo espacios viajan como null:
// las entidades de la API rechazan el texto vacio
export function vacioANull(valor: string | null | undefined): string | null {
  return valor && valor.trim().length > 0 ? valor : null;
}
