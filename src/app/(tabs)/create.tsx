import { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  TextInput,
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { useRouter } from "expo-router";
import { useAuth } from "../_context/AuthContext";
import { uploadPostImage } from "../_lib/supabase/storage";
import { createPost } from "../_lib/supabase/posts";
import { Ionicons } from "@expo/vector-icons";
import { SafeAreaView } from "react-native-safe-area-context";

export default function CreatePostScreen() {
  const [image, setImage] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { session } = useAuth();
  const router = useRouter();

  const pickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });

    if (!result.canceled) {
      setImage(result.assets[0].uri);
    }
  };

  const handlePost = async () => {
    if (!image) {
      Alert.alert("Error", "Please select an image first.");
      return;
    }

    const userId = session?.user?.id;
    if (!userId) return;

    setIsSubmitting(true);
    try {
      const publicUrl = await uploadPostImage(userId, image);
      await createPost(userId, publicUrl, caption);
      
      Alert.alert("Success", "Moment shared!", [
        { text: "OK", onPress: () => {
          setImage(null);
          setCaption("");
          router.replace("/(tabs)");
        }}
      ]);
    } catch (error: any) {
      Alert.alert("Error", error.message || "Failed to share moment.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView edges={["top", "bottom"]} style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <Ionicons name="close" size={28} color="#000" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>NEW MOMENT</Text>
          <View style={{ width: 40 }} /> 
        </View>

        <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
          <TouchableOpacity 
            style={[styles.imagePicker, image && styles.imageSelected]} 
            onPress={pickImage}
            activeOpacity={0.9}
          >
            {image ? (
              <Image source={{ uri: image }} style={styles.previewImage} />
            ) : (
              <View style={styles.placeholder}>
                <View style={styles.cameraIconContainer}>
                  <Ionicons name="camera" size={40} color="#000" />
                </View>
                <Text style={styles.placeholderText}>Tap to select photo</Text>
              </View>
            )}
          </TouchableOpacity>

          <View style={styles.inputArea}>
            <Text style={styles.label}>CAPTION</Text>
            <TextInput
              style={styles.captionInput}
              placeholder="What's on your mind?"
              placeholderTextColor="#BBB"
              multiline
              value={caption}
              onChangeText={setCaption}
            />
          </View>

          <TouchableOpacity
            style={[styles.postButton, !image && styles.disabledButton]}
            onPress={handlePost}
            disabled={isSubmitting || !image}
          >
            {isSubmitting ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.postButtonText}>SHARE MOMENT</Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#fff" },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F0F0F0'
  },
  headerTitle: { fontSize: 16, fontWeight: '900', letterSpacing: 1 },
  closeBtn: { width: 40, height: 40, justifyContent: 'center' },
  scrollContent: { padding: 24, paddingBottom: 100 },
  imagePicker: {
    width: "100%",
    aspectRatio: 1,
    backgroundColor: "#F9F9F9",
    borderRadius: 32,
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#F0F0F0",
    marginBottom: 32,
  },
  imageSelected: { borderWidth: 0 },
  previewImage: { width: "100%", height: "100%" },
  placeholder: { alignItems: "center" },
  cameraIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#fff',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 2,
    marginBottom: 16
  },
  placeholderText: { color: "#AAA", fontSize: 15, fontWeight: '700' },
  inputArea: { marginBottom: 40 },
  label: { fontSize: 12, fontWeight: '900', color: '#BBB', letterSpacing: 1, marginBottom: 12 },
  captionInput: {
    width: "100%",
    minHeight: 120,
    backgroundColor: "#F9F9F9",
    borderRadius: 20,
    padding: 20,
    fontSize: 16,
    fontWeight: '600',
    color: "#000",
    textAlignVertical: "top",
    borderWidth: 1,
    borderColor: "#F0F0F0",
  },
  postButton: {
    width: "100%",
    backgroundColor: "#000",
    height: 64,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: "center",
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.2,
    shadowRadius: 20,
    elevation: 5
  },
  disabledButton: { backgroundColor: "#CCC", shadowOpacity: 0 },
  postButtonText: { color: "#fff", fontSize: 16, fontWeight: "900", letterSpacing: 1 },
});
