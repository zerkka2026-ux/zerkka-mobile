import React, { useEffect, useState, useRef } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from "react-native";
import { Feather, Ionicons, MaterialCommunityIcons } from "@expo/vector-icons";
import { useRoute, useNavigation } from "@react-navigation/native";
import { supabase } from "../lib/supabase";
import { getImageUrl } from "../lib/imageUrl";
import { getCurrentUser } from "../lib/auth";
import { addFavorite, removeFavorite, isFavorited } from "../lib/favorites";
import type { Home } from "../types";

type HomeWithReviews = Home & {
  Review?: { rating: number; comment: string; User?: { firstName: string } }[];
};

export default function HomeDetailScreen() {
  const route = useRoute();
  const navigation = useNavigation();
  const { homeId } = route.params as { homeId: string };

  const [home, setHome] = useState<HomeWithReviews | null>(null);
  const [loading, setLoading] = useState(true);
  const [isFav, setIsFav] = useState(false);
  const [userId, setUserId] = useState<string | null>(null);
  const [featuresScrollPosition, setFeaturesScrollPosition] = useState(0);
  
  const featuresScrollRef = useRef<ScrollView>(null);

  useEffect(() => {
    loadHomeDetails();
    loadUser();
  }, [homeId]);

  const loadUser = async () => {
    const user = await getCurrentUser();
    setUserId(user?.id || null);
    if (user?.id) {
      const favStatus = await isFavorited(user.id, homeId);
      setIsFav(favStatus);
    }
  };

  const loadHomeDetails = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("Home")
        .select(
          `
          *,
          Review (
            rating,
            comment,
            User (
              firstName
            )
          )
        `
        )
        .eq("id", homeId)
        .single();

      if (error) {
        Alert.alert("Error", "No se pudo cargar el detalle");
        navigation.goBack();
        return;
      }

      setHome(data as HomeWithReviews);
    } catch (err) {
      Alert.alert("Error", "No se pudo cargar el detalle");
    } finally {
      setLoading(false);
    }
  };

  const handleToggleFavorite = async () => {
    if (!userId) {
      Alert.alert("Error", "Debes iniciar sesión");
      return;
    }

    try {
      if (isFav) {
        const { data } = await supabase
          .from("Favorite")
          .select("id")
          .eq("userId", userId)
          .eq("homeId", homeId)
          .single();

        if (data) {
          await removeFavorite(data.id);
          setIsFav(false);
        }
      } else {
        await addFavorite(userId, homeId);
        setIsFav(true);
      }
    } catch (error) {
      Alert.alert("Error", "No se pudo cambiar el favorito");
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#ea580c" />
      </View>
    );
  }

  if (!home) {
    return null;
  }

  const avgRating =
    home.Review && home.Review.length > 0
      ? (
          home.Review.reduce((sum, r) => sum + r.rating, 0) / home.Review.length
        ).toFixed(1)
      : null;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.imageContainer}>
        <Image
          source={{
            uri: getImageUrl(home.photo || "") || "https://via.placeholder.com/400x300",
          }}
          style={styles.heroImage}
        />
        <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
          <Text style={styles.backButtonText}>←</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.favoriteButtonTop} onPress={handleToggleFavorite}>
          <Feather 
            name="heart" 
            size={24} 
            color={isFav ? "#ef4444" : "#fff"} 
            style={{ opacity: isFav ? 1 : 0.9 }}
          />
        </TouchableOpacity>
      </View>

      <View style={styles.content}>
        <View style={styles.header}>
          <View style={styles.headerLeft}>
            <Text style={styles.title}>{home.title || "Sin título"}</Text>
            <View style={styles.locationRow}>
              <Feather name="map-pin" size={16} color="#64748b" />
              <Text style={styles.location}>
                {home.municipality || "Ciudad"}, {home.country || "País"}
              </Text>
            </View>
          </View>
          {true && (
            <View style={[styles.ratingBox, !avgRating && styles.ratingBoxEmpty]}>
              <Feather 
                name="star" 
                size={16} 
                color={avgRating ? "#f59e0b" : "#cbd5e1"} 
                style={{ marginRight: 4 }} 
              />
              {avgRating ? (
                <>
                  <Text style={styles.ratingText}>{avgRating}</Text>
                  <Text style={styles.reviewCount}>({home.Review?.length || 0})</Text>
                </>
              ) : (
                <Text style={[styles.reviewCount, styles.noReviewsLabel]}>Sin reseñas</Text>
              )}
            </View>
          )}
        </View>

        <View style={styles.priceBox}>
          <Text style={styles.price}>
            ${home.price ? home.price.toLocaleString() : "0"}
          </Text>
          <Text style={styles.priceLabel}>/ noche</Text>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Características</Text>
          <View style={styles.featuresContainer}>
            <ScrollView
              ref={featuresScrollRef}
              horizontal
              showsHorizontalScrollIndicator={false}
              scrollEventThrottle={16}
              onScroll={(event) => {
                setFeaturesScrollPosition(event.nativeEvent.contentOffset.x);
              }}
              style={styles.featuresScroll}
              contentContainerStyle={styles.features}
            >
              {home.guests && (
                <View style={styles.feature}>
                  <Feather name="users" size={24} color="#334155" />
                  <Text style={styles.featureText}>{home.guests}</Text>
                  <Text style={styles.featureLabel}>huéspedes</Text>
                </View>
              )}
              {home.bedrooms && (
                <View style={styles.feature}>
                  <Ionicons name="bed-outline" size={24} color="#334155" />
                  <Text style={styles.featureText}>{home.bedrooms}</Text>
                  <Text style={styles.featureLabel}>hab.</Text>
                </View>
              )}
              {home.bathrooms && (
                <View style={styles.feature}>
                  <MaterialCommunityIcons name="shower" size={24} color="#334155" />
                  <Text style={styles.featureText}>{home.bathrooms}</Text>
                  <Text style={styles.featureLabel}>baños</Text>
                </View>
              )}
              {home.categoryName && (
                <View style={styles.feature}>
                  <Feather name="home" size={24} color="#334155" />
                  <Text style={styles.featureText} numberOfLines={1}>
                    {home.categoryName}
                  </Text>
                </View>
              )}
            </ScrollView>
            <View style={styles.scrollProgressBar}>
              <View 
                style={[
                  styles.scrollProgressFill,
                  { width: `${Math.min((featuresScrollPosition / 100) * 100, 100)}%` }
                ]} 
              />
            </View>
          </View>
        </View>

        {home.description && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Descripción</Text>
            <Text style={styles.description}>{home.description}</Text>
          </View>
        )}

        {home.exactAddress && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Dirección</Text>
            <Text style={styles.description}>{home.exactAddress}</Text>
          </View>
        )}

        {home.checkInTime && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Check-in</Text>
            <Text style={styles.description}>{home.checkInTime}</Text>
          </View>
        )}

        {home.contactNumber && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Contacto</Text>
            <Text style={styles.description}>{home.contactNumber}</Text>
          </View>
        )}

        {home.Review && home.Review.length > 0 ? (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reseñas ({home.Review.length})</Text>
            {home.Review.slice(0, 3).map((review, index) => (
              <View key={index} style={styles.reviewCard}>
                <View style={styles.reviewHeader}>
                  <Text style={styles.reviewAuthor}>
                    {review.User?.firstName || "Usuario"}
                  </Text>
                  <View style={styles.reviewRatingRow}>
                    <Feather name="star" size={14} color="#f59e0b" />
                    <Text style={styles.reviewRating}> {review.rating}</Text>
                  </View>
                </View>
                <Text style={styles.reviewComment}>{review.comment}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reseñas</Text>
            <View style={styles.noReviewsBox}>
              <Feather name="star" size={32} color="#cbd5e1" />
              <Text style={styles.noReviewsText}>Sin reseñas aún</Text>
              <Text style={styles.noReviewsSubtext}>Sé el primero en dejar una reseña</Text>
            </View>
          </View>
        )}

        <TouchableOpacity style={styles.reserveButton}>
          <Text style={styles.reserveButtonText}>Reservar</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#ffffff",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#f8fafc",
  },
  imageContainer: {
    position: "relative",
    height: 300,
    backgroundColor: "#e2e8f0",
  },
  heroImage: {
    width: "100%",
    height: "100%",
  },
  backButton: {
    position: "absolute",
    top: 40,
    left: 16,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.9)",
    justifyContent: "center",
    alignItems: "center",
  },
  backButtonText: {
    fontSize: 24,
    color: "#0f172a",
  },
  favoriteButtonTop: {
    position: "absolute",
    top: 40,
    right: 16,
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
  content: {
    padding: 16,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },
  headerLeft: {
    flex: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
    marginBottom: 8,
  },
  locationRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  location: {
    fontSize: 14,
    color: "#64748b",
    marginLeft: 4,
  },
  ratingBox: {
    backgroundColor: "#fef3c7",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  ratingText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#92400e",
  },
  reviewCount: {
    fontSize: 12,
    color: "#92400e",
  },
  noReviewsLabel: {
    color: "#94a3b8",
  },
  ratingBoxEmpty: {
    backgroundColor: "#f1f5f9",
  },
  noReviewsBox: {
    backgroundColor: "#f8fafc",
    padding: 24,
    borderRadius: 12,
    alignItems: "center",
    gap: 12,
  },
  noReviewsText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
  },
  noReviewsSubtext: {
    fontSize: 14,
    color: "#64748b",
  },
  priceBox: {
    flexDirection: "row",
    alignItems: "baseline",
    marginBottom: 24,
  },
  price: {
    fontSize: 32,
    fontWeight: "700",
    color: "#ea580c",
  },
  priceLabel: {
    fontSize: 14,
    color: "#64748b",
    marginLeft: 4,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  featuresContainer: {
    position: "relative",
  },
  featuresScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  features: {
    flexDirection: "row",
    gap: 16,
    paddingRight: 16,
  },
  feature: {
    flexDirection: "column",
    alignItems: "center",
    backgroundColor: "#f1f5f9",
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderRadius: 12,
    gap: 8,
    minWidth: 100,
    justifyContent: "center",
  },
  featureIcon: {
    fontSize: 18,
  },
  featureText: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
  },
  featureLabel: {
    fontSize: 12,
    color: "#64748b",
    fontWeight: "500",
  },
  scrollIndicator: {
    height: 3,
    backgroundColor: "#e2e8f0",
    borderRadius: 2,
    marginTop: 8,
  },
  scrollProgressBar: {
    height: 3,
    backgroundColor: "#e2e8f0",
    borderRadius: 2,
    marginTop: 8,
    overflow: "hidden",
  },
  scrollProgressFill: {
    height: "100%",
    backgroundColor: "#cbd5e1",
    borderRadius: 2,
  },
  description: {
    fontSize: 14,
    lineHeight: 22,
    color: "#475569",
  },
  reviewCard: {
    backgroundColor: "#f8fafc",
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  reviewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  reviewAuthor: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
  },
  reviewRatingRow: {
    flexDirection: "row",
    alignItems: "center",
  },
  reviewRating: {
    fontSize: 12,
    color: "#92400e",
    fontWeight: "600",
  },
  reviewComment: {
    fontSize: 13,
    color: "#64748b",
    lineHeight: 20,
  },
  reserveButton: {
    backgroundColor: "#ea580c",
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
    marginBottom: 32,
  },
  reserveButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
});
