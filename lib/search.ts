import { supabase } from "./supabase";
import { Home } from "../types";

export interface SearchFilters {
  location?: string;
  minPrice?: number;
  maxPrice?: number;
  guests?: number;
  category?: string;
}

export async function searchHomes(filters: SearchFilters): Promise<Home[]> {
  try {
    let query = supabase
      .from("Home")
      .select("*")
      .eq("addedCategory", true)
      .eq("addedDescription", true)
      .eq("addedLocation", true);

    if (filters.location) {
      const location = filters.location.toLowerCase();
      query = query.or(
        `country.ilike.%${location}%,municipality.ilike.%${location}%`
      );
    }

    if (filters.minPrice !== undefined) {
      query = query.gte("price", filters.minPrice);
    }

    if (filters.maxPrice !== undefined) {
      query = query.lte("price", filters.maxPrice);
    }

    if (filters.guests !== undefined) {
      query = query.gte("guests", filters.guests);
    }

    if (filters.category) {
      query = query.eq("categoryName", filters.category);
    }

    const { data, error } = await query;

    if (error) {
      console.error("Error searching homes:", error);
      return [];
    }

    return data || [];
  } catch (error) {
    console.error("Error in searchHomes:", error);
    return [];
  }
}
