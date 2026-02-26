const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL!;

export function getImageUrl(photoPath: string | null | undefined): string | null {
  if (!photoPath) return null;

  // Si ya es una URL completa, retornarla
  if (photoPath.startsWith("http")) {
    return photoPath;
  }

  // Si es una ruta relativa, construir la URL completa
  return `${SUPABASE_URL}/storage/v1/object/public/images/${photoPath}`;
}
