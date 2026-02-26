import { supabase } from "./supabase";
import { Reservation, Home } from "../types";

export interface ReservationWithHome extends Reservation {
  Home?: Home;
}

export async function getUserReservations(
  userId: string
): Promise<ReservationWithHome[]> {
  try {
    const { data, error } = await supabase
      .from("Reservation")
      .select(
        `
        id,
        startDate,
        endDate,
        nights,
        totalAmount,
        status,
        createdAt,
        userId,
        homeId,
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
      .eq("userId", userId)
      .order("startDate", { ascending: false });

    if (error) {
      console.error("Error fetching reservations:", error);
      return [];
    }

    return (data as any) || [];
  } catch (error) {
    console.error("Error in getUserReservations:", error);
    return [];
  }
}

export async function getHostReservations(
  userId: string
): Promise<ReservationWithHome[]> {
  try {
    // Primero obtener los homes del usuario
    const { data: homes, error: homesError } = await supabase
      .from("Home")
      .select("id")
      .eq("userId", userId);

    if (homesError || !homes || homes.length === 0) {
      return [];
    }

    const homeIds = homes.map((h) => h.id);

    // Luego obtener las reservaciones de esos homes
    const { data, error } = await supabase
      .from("Reservation")
      .select(
        `
        id,
        startDate,
        endDate,
        nights,
        totalAmount,
        status,
        createdAt,
        userId,
        homeId,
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
      .in("homeId", homeIds)
      .order("startDate", { ascending: false });

    if (error) {
      console.error("Error fetching host reservations:", error);
      return [];
    }

    return (data as any) || [];
  } catch (error) {
    console.error("Error in getHostReservations:", error);
    return [];
  }
}

export async function cancelReservation(
  reservationId: string
): Promise<boolean> {
  try {
    const { error } = await supabase
      .from("Reservation")
      .update({ status: "CANCELLED" })
      .eq("id", reservationId);

    if (error) {
      console.error("Error cancelling reservation:", error);
      return false;
    }

    return true;
  } catch (error) {
    console.error("Error in cancelReservation:", error);
    return false;
  }
}
