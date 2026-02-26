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
import { useFocusEffect } from "@react-navigation/native";
import { getCurrentUser } from "../lib/auth";
import { getUserReservations, cancelReservation } from "../lib/reservations";
import { getImageUrl } from "../lib/imageUrl";
import { ReservationWithHome } from "../lib/reservations";

const STATUS_COLORS: Record<string, string> = {
  PENDING: "#f59e0b",
  CONFIRMED: "#10b981",
  CANCELLED: "#ef4444",
  COMPLETED: "#8b5cf6",
};

const STATUS_LABELS: Record<string, string> = {
  PENDING: "Pendiente",
  CONFIRMED: "Confirmada",
  CANCELLED: "Cancelada",
  COMPLETED: "Completada",
};

export default function ReservationsScreen() {
  const [reservations, setReservations] = useState<ReservationWithHome[]>([]);
  const [loading, setLoading] = useState(true);
  const [userId, setUserId] = useState<string | null>(null);

  const loadReservations = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    const data = await getUserReservations(userId);
    setReservations(data);
    setLoading(false);
  }, [userId]);

  useFocusEffect(
    React.useCallback(() => {
      loadReservations();
    }, [loadReservations])
  );

  useEffect(() => {
    const loadUser = async () => {
      const user = await getCurrentUser();
      setUserId(user?.id || null);
    };
    loadUser();
  }, []);

  useEffect(() => {
    loadReservations();
  }, [loadReservations]);

  const handleCancelReservation = (reservationId: string) => {
    Alert.alert("Cancelar reserva", "¿Deseas cancelar esta reservación?", [
      { text: "No", style: "cancel" },
      {
        text: "Sí, cancelar",
        style: "destructive",
        onPress: async () => {
          const success = await cancelReservation(reservationId);
          if (success) {
            await loadReservations();
          } else {
            Alert.alert("Error", "No se pudo cancelar la reserva");
          }
        },
      },
    ]);
  };

  const renderReservation = ({ item }: { item: ReservationWithHome }) => {
    const home = item.Home;
    const startDate = new Date(item.startDate).toLocaleDateString("es-VE");
    const endDate = new Date(item.endDate).toLocaleDateString("es-VE");
    const statusColor = STATUS_COLORS[item.status] || "#64748b";
    const statusLabel = STATUS_LABELS[item.status] || item.status;

    return (
      <View style={styles.card}>
        <Image
          source={{
            uri: getImageUrl(home?.photo || "") || "https://via.placeholder.com/300x200",
          }}
          style={styles.image}
          defaultSource={require("../assets/placeholder.webp.webp")}
        />
        <View style={styles.content}>
          <View style={styles.header}>
            <Text style={styles.title} numberOfLines={2}>
              {home?.title || "Sin título"}
            </Text>
            <View
              style={[styles.statusBadge, { backgroundColor: statusColor }]}
            >
              <Text style={styles.statusText}>{statusLabel}</Text>
            </View>
          </View>
          <Text style={styles.location}>
            📍 {home?.municipality || "Sin ubicación"}
          </Text>
          <View style={styles.dates}>
            <Text style={styles.dateLabel}>
              📅 {startDate} - {endDate}
            </Text>
            <Text style={styles.nights}>({item.nights} noches)</Text>
          </View>
          <View style={styles.footer}>
            <Text style={styles.total}>
              Total: ${item.totalAmount.toLocaleString()}
            </Text>
            {item.status === "PENDING" && (
              <TouchableOpacity
                onPress={() => handleCancelReservation(item.id)}
                style={styles.cancelBtn}
              >
                <Text style={styles.cancelBtnText}>Cancelar</Text>
              </TouchableOpacity>
            )}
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

  if (reservations.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.headerView}>
          <Text style={styles.headerTitle}>Reservas</Text>
        </View>
        <View style={styles.emptyBox}>
          <Text style={styles.emptyText}>📅</Text>
          <Text style={styles.emptyTitle}>Sin reservas</Text>
          <Text style={styles.emptySubtext}>
            Tus reservaciones aparecerán aquí
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.headerView}>
        <Text style={styles.headerTitle}>Reservas</Text>
      </View>
      <FlatList
        data={reservations}
        renderItem={renderReservation}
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
  headerView: {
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
    height: 180,
    backgroundColor: "#e2e8f0",
  },
  content: {
    padding: 12,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
    flex: 1,
    marginRight: 8,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#ffffff",
  },
  location: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 6,
  },
  dates: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 8,
  },
  dateLabel: {
    fontSize: 12,
    color: "#0f172a",
    fontWeight: "500",
  },
  nights: {
    fontSize: 11,
    color: "#94a3b8",
    marginLeft: 4,
  },
  footer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  total: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ea580c",
  },
  cancelBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    backgroundColor: "#fee2e2",
    borderRadius: 6,
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#ef4444",
  },
});
