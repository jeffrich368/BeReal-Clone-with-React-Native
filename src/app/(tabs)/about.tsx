import { Activity } from "react";
import { Text, View, StyleSheet, TextInput, ActivityIndicator, Button } from "react-native";
import { Image } from 'expo-image';

export default function About() {
    return (
        <View style={styles.container}>
            <Image 
                source={{
                    uri: "https://example.com/image.png",
                }}
                style={styles.image}
            />
        </View>
    );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  image: {
    width: 200,
    height: 200,
  },
});
