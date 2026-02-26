import { supabase } from "./supabase";
import { ensureUserExists } from "./auth";
import { Home, Favorite } from "../types";

export interface FavoriteWithHome extends Favorite {
  Home?: Home;
}

export async function getFavorites(userId: string): Promise<FavoriteWithHome[]> {
  try {
    const { data, error } = await supabase
      .from("Favorite")
      .select(
        `
        id,
        userId,
        homeId,
        createAt,
        Home (
          id,
          title,
          price,
          photo,
          categoryName,
          country,
          municipality,
          addedCategory,
          addedDescription,
          addedLocation
        )
      `
      )
      .eq("userId", userId);

    if (error) {
      console.error("Error fetching favorites:", error);
      return [];
    }

    return (data as any) || [];
  } catch (error) {
    console.error("Error in getFavorites:", error);
    return [];
  }
}

// Función auxiliar para generar UUID v4
function generateUUID(): string {
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
    const r = Math.random() * 16 | 0,
      v = c === 'x' ? r : (r & 0x3 | 0x8);
    return v.toString(16);
  });
}

export async function addFavorite(
  userId: string,
  homeId: string
): Promise<boolean> {
  try {
    // Primero, asegurar que el usuario existe en la tabla User
    const userExists = await ensureUserExists(userId);
    if (!userExists) {
      console.error("User does not exist and could not be created");
      return false;
    }

    const { error } = await supabase.from("Favorite").insert({
      id: generateUUID(), // Generar UUID en el cliente
      userId,
      homeId,
    });

    if (error) {
      console.error("Error adding favorite:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in addFavorite:", error);
    return false;
  }
}

export async function removeFavorite(favoriteId: string): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("Favorite")
      .delete()
      .eq("id", favoriteId);

    if (error) {
      console.error("Error removing favorite:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in removeFavorite:", error);
    return false;
  }
}

export async function isFavorited(
  userId: string,
  homeId: string
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .from("Favorite")
      .select("id")
      .eq("userId", userId)
      .eq("homeId", homeId)
      .single();

    if (error && error.code !== "PGRST116") {
      console.error("Error checking favorite:", error);
      return false;
    }

    return !!data;
  } catch (error) {
    console.error("Error in isFavorited:", error);
    return false;
  }
}
