import React, { useEffect, useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather } from "@expo/vector-icons";
import { useFocusEffect } from "@react-navigation/native";
import { getCurrentUser } from "../lib/auth";
import { getFavorites, removeFavorite } from "../lib/favorites";
import { getImageUrl } from "../lib/imageUrl";
import { FavoriteWithHome } from "../lib/favorites";

export default function FavoritesScreen() {
  const [favorites, setFavorites] = useState<FavoriteWithHome[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const loadFavorites = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const data = await getFavorites(userId);
    setFavorites(data);
    setLoading(false);
  }, [userId]);

  useFocusEffect(
    React.useCallback(() => {
      loadFavorites();
    }, [loadFavorites])
  );

  useEffect(() => {
    const loadUser = async () => {
      const user = await getCurrentUser();
      setUserId(user?.id || null);
    };
    loadUser();
  }, []);

  useEffect(() => {
    loadFavorites();
  }, [loadFavorites]);

  const handleRemoveFavorite = (favoriteId: string, homeTitle: string) => {
    Alert.alert(
      "Eliminar favorito",
      `¿Eliminar "${homeTitle}" de favoritos?`,
      [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: async () => {
            const success = await removeFavorite(favoriteId);
            if (success) {
              setFavorites(favorites.filter((f) => f.id !== favoriteId));
            } else {
              Alert.alert("Error", "No se pudo eliminar el favorito");
            }
          },
        },
      ]
    );
  };

  const renderFavorite = ({ item }: { item: FavoriteWithHome }) => {
    const home = item.Home;
    if (!home) return null;

    return (
      <View style={styles.card}>
        <Image
          source={{
            uri: getImageUrl(home.photo || "") || "https://via.placeholder.com/300x200",
          }}
          style={styles.image}
          defaultSource={require("../assets/placeholder.webp.webp")}
        />
        <View style={styles.content}>
          <Text style={styles.title} numberOfLines={2}>
            {home.title || "Sin título"}
          </Text>
          <View style={styles.locationRow}>
            <Feather name="map-pin" size={14} color="#64748b" />
            <Text style={styles.location}>
              {home.municipality || "Sin ubicación"}, {home.country}
            </Text>
          </View>
          <View style={styles.footer}>
            <Text style={styles.price}>
              ${home.price ? home.price.toLocaleString() : "0"}/noche
            </Text>
            <TouchableOpacity
              onPress={() => handleRemoveFavorite(item.id, home.title || "")}
              style={styles.removeBtn}
            >
              <Feather name="trash-2" size={18} color="#ef4444" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  if (favorites.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Favoritos</Text>
        </View>
        <View style={styles.emptyBox}>
          <Feather name="heart" size={64} color="#cbd5e1" style={{ marginBottom: 16 }} />
          <Text style={styles.emptyTitle}>Sin favoritos aún</Text>
          <Text style={styles.emptySubtext}>
            Guarda propiedades que te interesen
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Favoritos</Text>
      </View>
      <FlatList
        data={favorites}
        renderItem={renderFavorite}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContent}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f8fafc",
  },
  header: {
    paddingVertical: 20,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
  },
  emptyBox: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  emptyText: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: "#64748b",
    textAlign: "center",
  },
  listContent: {
    padding: 16,
  },
  card: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 16,
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  image: {
    width: "100%",
    height: 200,
    backgroundColor: "#e2e8f0",
  },
  content: {
    padding: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 8,
  },
  location: {
    fontSize: 12,
    color: "#64748b",
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  price: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ea580c",
  },
  removeBtn: {
    padding: 8,
    justifyContent: "center",
    alignItems: "center",
  },
});
