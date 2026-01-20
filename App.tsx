import { StatusBar } from 'expo-status-bar';
import { StyleSheet, Text, View } from 'react-native';

export default function App() {
    return (
        <View style={styles.container}>
            <Text style={styles.title}>ROTT</Text>
            <Text style={styles.subtitle}>Return On Time & Trash</Text>
            <StatusBar style="light" />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#000',
        alignItems: 'center',
        justifyContent: 'center',
    },
    title: {
        color: '#fff',
        fontSize: 48,
        fontWeight: 'bold',
        letterSpacing: 8,
    },
    subtitle: {
        color: '#666',
        fontSize: 14,
        marginTop: 8,
        letterSpacing: 2,
    },
});
