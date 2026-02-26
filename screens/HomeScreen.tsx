import React, { useEffect, useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useFocusEffect, useNavigation } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { supabase } from "../lib/supabase";
import { signOut, getCurrentUser } from "../lib/auth";
import { getImageUrl } from "../lib/imageUrl";
import { addFavorite, removeFavorite, isFavorited } from "../lib/favorites";
import type { Home } from "../types";

type HomeWithReviews = Home & { Review?: { rating: number }[] };

type RootStackParamList = {
  HomeDetail: { homeId: string };
  [key: string]: any;
};

type HomeScreenNavigationProp = NativeStackNavigationProp<RootStackParamList, 'HomeDetail'>;

const CATEGORY_OPTIONS = [
  { label: "Todos", value: null },
  { label: "Apartamento", value: "apartment" },
  { label: "Casa", value: "house" },
  { label: "Villa", value: "villa" },
  { label: "Playa", value: "beach" },
  { label: "Montana", value: "mountain" },
];

export default function HomeScreen() {
  const [homes, setHomes] = useState<HomeWithReviews[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [userId, setUserId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [loadingFavorites, setLoadingFavorites] = useState(false);
  
  const navigation = useNavigation<HomeScreenNavigationProp>();

  const activeCategoryLabel = useMemo(() => {
    return CATEGORY_OPTIONS.find((item) => item.value === selectedCategory)?.label;
  }, [selectedCategory]);

  // Declarar todas las funciones ANTES de los useEffect
  const loadHomes = async () => {
    setLoading(true);
    setError(null);
    try {
      let query = supabase
        .from("Home")
        .select(
          "id,title,description,photo,price,country,municipality,categoryName,guests,bedrooms,createdAt,Review(rating)"
        )
        .eq("addedCategory", true)
        .eq("addedLocation", true)
        .eq("addedDescription", true)
        .order("createdAt", { ascending: false });

      if (selectedCategory) {
        query = query.eq("categoryName", selectedCategory);
      }

      if (searchTerm) {
        const escaped = searchTerm.replace(/%/g, "\\%").replace(/_/g, "\\_");
        query = query.or(
          `title.ilike.%${escaped}%,country.ilike.%${escaped}%,municipality.ilike.%${escaped}%`
        );
      }

      const { data, error: fetchError } = await query;

      if (fetchError) {
        setError(fetchError.message);
        setHomes([]);
        return;
      }

      setHomes((data as HomeWithReviews[]) || []);
    } catch (err) {
      setError("No se pudo cargar la data");
      setHomes([]);
    } finally {
      setLoading(false);
    }
  };

  const loadFavoriteStatus = async () => {
    if (!userId || homes.length === 0) return;
    setLoadingFavorites(true);
    const favoriteSet = new Set<string>();
    
    for (const home of homes) {
      const isFav = await isFavorited(userId, home.id);
      if (isFav) {
        favoriteSet.add(home.id);
      }
    }
    
    setFavorites(favoriteSet);
    setLoadingFavorites(false);
  };

  // useEffect hooks después de las funciones
  useEffect(() => {
    const loadUser = async () => {
      const user = await getCurrentUser();
      setUserId(user?.id || null);
    };
    loadUser();
  }, []);

  useFocusEffect(
    React.useCallback(() => {
      if (userId && homes.length > 0) {
        loadFavoriteStatus();
      }
    }, [userId, homes])
  );

  useEffect(() => {
    loadHomes();
  }, [selectedCategory, searchTerm]);

  useEffect(() => {
    if (userId && homes.length > 0) {
      loadFavoriteStatus();
    }
  }, [homes, userId]);

  const handleToggleFavorite = async (homeId: string) => {
    if (!userId) {
      Alert.alert("Error", "Debes iniciar sesión para agregar favoritos");
      return;
    }

    const isFav = favorites.has(homeId);
    
    try {
      if (isFav) {
        // Encontrar el ID del favorito para eliminarlo
        const { data } = await supabase
          .from("Favorite")
          .select("id")
          .eq("userId", userId)
          .eq("homeId", homeId)
          .single();

        if (data) {
          await removeFavorite(data.id);
          const newFavorites = new Set(favorites);
          newFavorites.delete(homeId);
          setFavorites(newFavorites);
        }
      } else {
        await addFavorite(userId, homeId);
        const newFavorites = new Set(favorites);
        newFavorites.add(homeId);
        setFavorites(newFavorites);
      }
    } catch (error) {
      Alert.alert("Error", "No se pudo cambiar el estado del favorito");
    }
  };

  const handleSearch = () => {
    setSearchTerm(searchInput.trim());
  };

  const handleClearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
  };

  const handleSignOut = async () => {
    const result = await signOut();
    if (!result.success) {
      Alert.alert("Error", result.error || "No se pudo cerrar sesion");
    }
  };

  const renderCard = ({ item }: { item: HomeWithReviews }) => {
    const ratingCount = item.Review?.length || 0;
    const avgRating =
      ratingCount > 0
        ? (item.Review!.reduce((sum, r) => sum + r.rating, 0) / ratingCount).toFixed(1)
        : null;
    const categoryLabel = item.categoryName
      ? item.categoryName === "apartment"
        ? "Apartamento"
        : item.categoryName === "house"
        ? "Casa"
        : item.categoryName === "villa"
        ? "Villa"
        : item.categoryName.replace(/_/g, " ")
      : null;
    
    const isFav = favorites.has(item.id);

    return (
      <TouchableOpacity 
        style={styles.card}
        onPress={() => navigation.navigate('HomeDetail', { homeId: item.id })}
        activeOpacity={0.8}
      >
        <View style={styles.cardImageWrapper}>
          {item.photo ? (
            <Image 
              source={{ uri: getImageUrl(item.photo) || "" }} 
              style={styles.cardImage}
            />
          ) : (
            <View style={styles.imagePlaceholder} />
          )}

          <TouchableOpacity
            style={styles.favoriteButton}
            onPress={() => handleToggleFavorite(item.id)}
          >
            <Text style={styles.favoriteIcon}>{isFav ? "❤️" : "🤍"}</Text>
          </TouchableOpacity>

          {categoryLabel ? (
            <View style={styles.categoryBadge}>
              <Text style={styles.categoryBadgeText}>{categoryLabel}</Text>
            </View>
          ) : null}

          {avgRating && ratingCount > 0 ? (
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>★ {avgRating}</Text>
            </View>
          ) : null}
        </View>
        <View style={styles.cardBody}>
          <Text style={styles.cardTitle} numberOfLines={1}>
            {item.title || "Sin titulo"}
          </Text>
          <Text style={styles.cardMeta} numberOfLines={1}>
            {(item.municipality || "Ciudad") + " • " + (item.country || "Pais")}
          </Text>
          {(item.guests || item.bedrooms) && (
            <Text style={styles.cardSmall} numberOfLines={1}>
              {item.guests ? `${item.guests} huesped${item.guests === "1" ? "" : "es"}` : ""}
              {item.guests && item.bedrooms ? " · " : ""}
              {item.bedrooms ? `${item.bedrooms} hab.` : ""}
            </Text>
          )}
          <Text style={styles.cardPrice}>
            {item.price ? `Desde $${item.price}` : "Precio no disponible"}
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Xerkka</Text>
          <Text style={styles.subtitle}>Descubre lugares increibles</Text>
        </View>
        <TouchableOpacity style={styles.logoutButton} onPress={handleSignOut}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.searchCard}>
        <Text style={styles.searchLabel}>Busca por ciudad o lugar</Text>
        <View style={styles.searchRow}>
          <TextInput
            placeholder="Ej: Caracas, Valencia"
            placeholderTextColor="#94a3b8"
            style={styles.searchInput}
            value={searchInput}
            onChangeText={setSearchInput}
            onSubmitEditing={handleSearch}
            returnKeyType="search"
          />
          <TouchableOpacity style={styles.searchButton} onPress={handleSearch}>
            <Text style={styles.searchButtonText}>Buscar</Text>
          </TouchableOpacity>
        </View>
        {(searchInput || searchTerm) && (
          <TouchableOpacity onPress={handleClearSearch}>
            <Text style={styles.clearSearchText}>Limpiar busqueda</Text>
          </TouchableOpacity>
        )}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Categorias</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View style={styles.categoryRow}>
            {CATEGORY_OPTIONS.map((item) => {
              const isActive = item.value === selectedCategory || (!item.value && !selectedCategory);
              return (
                <TouchableOpacity
                  key={item.label}
                  style={[styles.categoryChip, isActive && styles.categoryChipActive]}
                  onPress={() => setSelectedCategory(item.value)}
                >
                  <Text style={[styles.categoryText, isActive && styles.categoryTextActive]}>
                    {item.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </ScrollView>
        {activeCategoryLabel && selectedCategory ? (
          <Text style={styles.activeFilterText}>Filtro: {activeCategoryLabel}</Text>
        ) : null}
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Listados</Text>
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="small" color="#ea580c" />
            <Text style={styles.loadingText}>Cargando propiedades...</Text>
          </View>
        ) : error ? (
          <View style={styles.errorBox}>
            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : homes.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyText}>
              Este destino pronto tendra muchos listados
            </Text>
            <Text style={styles.emptySubtext}>
              Verifica otra categoria o crea tu propio listado
            </Text>
          </View>
        ) : (
          <FlatList
            data={homes}
            keyExtractor={(item) => item.id}
            renderItem={renderCard}
            numColumns={2}
            columnWrapperStyle={styles.cardRow}
            contentContainerStyle={styles.listContent}
            showsVerticalScrollIndicator={false}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
    paddingHorizontal: 16,
    paddingTop: 8,
  },
  header: {
    marginBottom: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 28,
    fontWeight: "700",
    color: "#0f172a",
  },
  subtitle: {
    marginTop: 4,
    fontSize: 14,
    color: "#64748b",
  },
  logoutButton: {
    backgroundColor: "#e2e8f0",
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  logoutText: {
    fontSize: 12,
    color: "#0f172a",
    fontWeight: "600",
  },
  searchCard: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
    marginBottom: 20,
  },
  searchLabel: {
    fontSize: 12,
    color: "#94a3b8",
    marginBottom: 8,
  },
  searchRow: {
    flexDirection: "row",
    gap: 10,
  },
  searchInput: {
    flex: 1,
    backgroundColor: "#f1f5f9",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0f172a",
  },
  searchButton: {
    backgroundColor: "#ea580c",
    borderRadius: 12,
    paddingVertical: 10,
    paddingHorizontal: 12,
    justifyContent: "center",
  },
  searchButtonText: {
    fontSize: 12,
    color: "#ffffff",
    fontWeight: "600",
  },
  clearSearchText: {
    marginTop: 8,
    fontSize: 12,
    color: "#64748b",
  },
  section: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  categoryRow: {
    flexDirection: "row",
    gap: 8,
  },
  categoryChip: {
    backgroundColor: "#fff7ed",
    borderColor: "#fdba74",
    borderWidth: 1,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 999,
  },
  categoryChipActive: {
    backgroundColor: "#ea580c",
    borderColor: "#ea580c",
  },
  categoryText: {
    fontSize: 12,
    color: "#9a3412",
    fontWeight: "600",
  },
  categoryTextActive: {
    color: "#ffffff",
  },
  activeFilterText: {
    marginTop: 8,
    fontSize: 12,
    color: "#64748b",
  },
  loadingBox: {
    backgroundColor: "#ffffff",
    borderRadius: 16,
    padding: 16,
    borderColor: "#e2e8f0",
    borderWidth: 1,
    alignItems: "center",
    gap: 8,
  },
  loadingText: {
    fontSize: 12,
    color: "#64748b",
  },
  errorBox: {
    backgroundColor: "#fff1f2",
    borderRadius: 16,
    padding: 16,
    borderColor: "#fecdd3",
    borderWidth: 1,
  },
  errorText: {
    fontSize: 12,
    color: "#e11d48",
  },
  emptyBox: {
    backgroundColor: "#f8fafc",
    borderRadius: 16,
    padding: 16,
    borderColor: "#e2e8f0",
    borderWidth: 1,
  },
  emptyText: {
    fontSize: 13,
    fontWeight: "600",
    color: "#0f172a",
  },
  emptySubtext: {
    marginTop: 6,
    fontSize: 12,
    color: "#64748b",
  },
  listContent: {
    paddingBottom: 16,
  },
  cardRow: {
    gap: 12,
  },
  card: {
    flex: 1,
    backgroundColor: "#ffffff",
    borderRadius: 16,
    overflow: "hidden",
    marginBottom: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  cardImageWrapper: {
    height: 130,
    backgroundColor: "#e2e8f0",
  },
  cardImage: {
    height: "100%",
    width: "100%",
  },
  imagePlaceholder: {
    flex: 1,
    backgroundColor: "#cbd5f5",
  },
  categoryBadge: {
    position: "absolute",
    top: 10,
    left: 10,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  categoryBadgeText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0f172a",
    textTransform: "uppercase",
  },
  ratingBadge: {
    position: "absolute",
    right: 10,
    bottom: 10,
    backgroundColor: "rgba(255,255,255,0.95)",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 999,
  },
  ratingText: {
    fontSize: 10,
    fontWeight: "700",
    color: "#0f172a",
  },
  favoriteButton: {
    position: "absolute",
    top: 10,
    right: 10,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  favoriteIcon: {
    fontSize: 24,
  },
  cardBody: {
    padding: 12,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  cardMeta: {
    fontSize: 11,
    color: "#64748b",
    marginBottom: 6,
  },
  cardSmall: {
    fontSize: 11,
    color: "#94a3b8",
    marginBottom: 6,
  },
  cardPrice: {
    fontSize: 12,
    fontWeight: "700",
    color: "#ea580c",
  },
});
