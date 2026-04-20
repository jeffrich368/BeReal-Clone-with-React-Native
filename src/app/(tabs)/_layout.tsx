import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Platform, View, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';

const { width } = Dimensions.get('window');

function CustomTabBar({ state, descriptors, navigation }: any) {
  return (
    <View style={styles.tabBarContainer}>
      <View style={styles.tabBarPill}>
        {state.routes.map((route: any, index: number) => {
          const { options } = descriptors[route.key];
          const isFocused = state.index === index;

          if (options.href === null) return null;

          const onPress = () => {
            const event = navigation.emit({
              type: 'tabPress',
              target: route.key,
              canPreventDefault: true,
            });

            if (!isFocused && !event.defaultPrevented) {
              navigation.navigate(route.name);
            }
          };

          let iconName: any;
          if (route.name === 'index') iconName = isFocused ? 'home' : 'home-outline';
          else if (route.name === 'create') iconName = isFocused ? 'add-circle' : 'add-circle-outline';

          // We only want index and create in the navbar
          if (route.name !== 'index' && route.name !== 'create') return null;

          return (
            <TouchableOpacity
              key={route.key}
              onPress={onPress}
              activeOpacity={0.8}
              style={[
                styles.tabItem,
                isFocused && styles.activeTabItem
              ]}
            >
              <Ionicons 
                name={iconName} 
                color={isFocused ? "#000" : "#C0C0C0"} 
                size={30} 
              />
              {isFocused && <View style={styles.activeDot} />}
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

export default function TabsLayout() {
  return (
    <Tabs
      tabBar={props => <CustomTabBar {...props} />}
      screenOptions={{
        headerShown: false,
      }}
    >
      <Tabs.Screen name="index" options={{ title: "Home" }} />
      <Tabs.Screen name="create" options={{ title: "Add" }} />
      <Tabs.Screen name="search" options={{ href: null }} />
      <Tabs.Screen name="profile" options={{ href: null }} />
      <Tabs.Screen name="about" options={{ href: null }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  tabBarContainer: {
    position: 'absolute',
    bottom: Platform.OS === 'ios' ? 40 : 24,
    width: '100%',
    alignItems: 'center',
  },
  tabBarPill: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 30,
    height: 64,
    width: width * 0.5, // Even more compact
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: 8,
    // Premium High-Contrast Shadows
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#F5F5F5',
  },
  tabItem: {
    width: 52,
    height: 48,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 18,
  },
  activeTabItem: {
    backgroundColor: '#F8F8F8', 
    borderWidth: 1,
    borderColor: '#F0F0F0',
  },
  activeDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#000',
    position: 'absolute',
    bottom: 8,
  }
});
