import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  FlatList,
  Image,
  ActivityIndicator,
} from "react-native";
import { searchHomes, SearchFilters } from "../lib/search";
import { getImageUrl } from "../lib/imageUrl";
import { Home } from "../types";

export default function SearchScreen() {
  const [location, setLocation] = useState("");
  const [priceMin, setPriceMin] = useState("");
  const [priceMax, setPriceMax] = useState("");
  const [guests, setGuests] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [results, setResults] = useState<Home[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);

  const categories = ["Apartamento", "Casa", "Villa", "Playa", "Montaña"];

  const handleSearch = async () => {
    const filters: SearchFilters = {
      location: location || undefined,
      minPrice: priceMin ? parseInt(priceMin) : undefined,
      maxPrice: priceMax ? parseInt(priceMax) : undefined,
      guests: guests ? parseInt(guests) : undefined,
      category: selectedCategory || undefined,
    };

    setLoading(true);
    const data = await searchHomes(filters);
    setResults(data);
    setSearched(true);
    setLoading(false);
  };

  const renderResult = ({ item }: { item: Home }) => (
    <View style={styles.resultCard}>
      <Image
        source={{
          uri: getImageUrl(item.photo || "") || "https://via.placeholder.com/300x200",
        }}
        style={styles.resultImage}
          defaultSource={require("../assets/placeholder.webp.webp")}
      />
      <View style={styles.resultContent}>
        <Text style={styles.resultTitle} numberOfLines={2}>
          {item.title || "Sin título"}
        </Text>
        <Text style={styles.resultLocation}>
          📍 {item.municipality || "Sin ubicación"}, {item.country}
        </Text>
        <View style={styles.resultFooter}>
          <Text style={styles.resultPrice}>
            ${item.price ? item.price.toLocaleString() : "0"}/noche
          </Text>
          {item.categoryName && (
            <Text style={styles.resultCategory}>{item.categoryName}</Text>
          )}
        </View>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Búsqueda Avanzada</Text>
      </View>

      <ScrollView style={styles.scrollContent}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Ubicación</Text>
          <TextInput
            style={styles.input}
            placeholder="Buscar país, ciudad..."
            placeholderTextColor="#94a3b8"
            value={location}
            onChangeText={setLocation}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Precio por noche</Text>
          <View style={styles.row}>
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Mín"
              placeholderTextColor="#94a3b8"
              value={priceMin}
              onChangeText={setPriceMin}
              keyboardType="numeric"
            />
            <TextInput
              style={[styles.input, styles.halfInput]}
              placeholder="Máx"
              placeholderTextColor="#94a3b8"
              value={priceMax}
              onChangeText={setPriceMax}
              keyboardType="numeric"
            />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Hospedaje</Text>
          <TextInput
            style={styles.input}
            placeholder="Número de huéspedes"
            placeholderTextColor="#94a3b8"
            value={guests}
            onChangeText={setGuests}
            keyboardType="numeric"
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Categoría</Text>
          {categories.map((cat) => (
            <TouchableOpacity
              key={cat}
              onPress={() =>
                setSelectedCategory(selectedCategory === cat ? null : cat)
              }
              style={styles.checkItem}
            >
              <Text style={styles.checkIcon}>
                {selectedCategory === cat ? "☑️" : "☐"}
              </Text>
              <Text style={styles.checkLabel}>{cat}</Text>
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.section}>
          <TouchableOpacity
            style={styles.searchButton}
            onPress={handleSearch}
            disabled={loading}
          >
            <Text style={styles.searchButtonText}>
              {loading ? "Buscando..." : "🔍 Buscar"}
            </Text>
          </TouchableOpacity>
        </View>

        {searched && !loading && (
          <>
            <View style={styles.resultsHeader}>
              <Text style={styles.resultsTitle}>
                {results.length} resultados encontrados
              </Text>
            </View>
            {results.length === 0 ? (
              <View style={styles.noResults}>
                <Text style={styles.noResultsText}>
                  No se encontraron resultados
                </Text>
              </View>
            ) : (
              <FlatList
                data={results}
                renderItem={renderResult}
                keyExtractor={(item) => item.id}
                scrollEnabled={false}
                contentContainerStyle={styles.resultsList}
              />
            )}
          </>
        )}
      </ScrollView>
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
  title: {
    fontSize: 24,
    fontWeight: "700",
    color: "#0f172a",
  },
  scrollContent: {
    flex: 1,
  },
  section: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 12,
  },
  input: {
    borderWidth: 1,
    borderColor: "#cbd5e1",
    borderRadius: 8,
    paddingVertical: 10,
    paddingHorizontal: 12,
    fontSize: 14,
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  row: {
    flexDirection: "row",
    gap: 12,
  },
  halfInput: {
    flex: 1,
  },
  checkItem: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  checkIcon: {
    fontSize: 18,
    marginRight: 12,
  },
  checkLabel: {
    fontSize: 14,
    color: "#0f172a",
    fontWeight: "500",
  },
  searchButton: {
    backgroundColor: "#ea580c",
    borderRadius: 8,
    paddingVertical: 14,
    alignItems: "center",
    marginTop: 20,
  },
  searchButtonText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#ffffff",
  },
  resultsHeader: {
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  resultsTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#0f172a",
  },
  resultsList: {
    paddingHorizontal: 16,
    paddingBottom: 20,
  },
  resultCard: {
    backgroundColor: "#ffffff",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: 12,
    shadowColor: "#0f172a",
    shadowOpacity: 0.06,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
  resultImage: {
    width: "100%",
    height: 160,
    backgroundColor: "#e2e8f0",
  },
  resultContent: {
    padding: 12,
  },
  resultTitle: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
    marginBottom: 4,
  },
  resultLocation: {
    fontSize: 12,
    color: "#64748b",
    marginBottom: 8,
  },
  resultFooter: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  resultPrice: {
    fontSize: 14,
    fontWeight: "700",
    color: "#ea580c",
  },
  resultCategory: {
    fontSize: 11,
    backgroundColor: "#f0f9ff",
    color: "#0369a1",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    fontWeight: "600",
  },
  noResults: {
    paddingHorizontal: 16,
    paddingVertical: 32,
    alignItems: "center",
  },
  noResultsText: {
    fontSize: 14,
    color: "#64748b",
  },
});
