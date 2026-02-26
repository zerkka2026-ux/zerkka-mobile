import { supabase } from "./supabase";

export async function signUpWithRole(
  email: string,
  password: string,
  role: "GUEST" | "HOST" = "GUEST"
) {
  try {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    // Crear usuario en la tabla User
    if (data.user?.id) {
      await ensureUserExists(data.user.id, email);
    }

    return { success: true, data };
  } catch (err) {
    return { error: "Error al crear cuenta" };
  }
}

export async function signInWithEmail(email: string, password: string) {
  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      return { error: error.message };
    }

    // Asegurar que el usuario existe en la tabla User
    if (data.user?.id) {
      await ensureUserExists(data.user.id, email);
    }

    return { success: true, data };
  } catch (err) {
    return { error: "Error al iniciar sesión" };
  }
}

export async function signOut() {
  try {
    const { error } = await supabase.auth.signOut();
    if (error) {
      return { error: error.message };
    }
    return { success: true };
  } catch (err) {
    return { error: "Error al cerrar sesión" };
  }
}

export async function getCurrentUser() {
  try {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    return user;
  } catch (err) {
    return null;
  }
}

// Crear o verificar que el usuario existe en la tabla User
export async function ensureUserExists(userId: string, email?: string) {
  try {
    // Verificar si existe
    const { data, error: queryError } = await supabase
      .from("User")
      .select("id")
      .eq("id", userId)
      .single();

    if (data) {
      return true; // Ya existe
    }

    // Si no existe, crear registro
    const { error: insertError } = await supabase.from("User").insert({
      id: userId,
      email: email || "",
      firstName: "Usuario",
      lastName: "Nuevo",
      role: "GUEST",
    });

    if (insertError) {
      console.error("Error creating user record:", insertError);
      return false;
    }

    return true;
  } catch (err) {
    console.error("Error in ensureUserExists:", err);
    return false;
  }
}
