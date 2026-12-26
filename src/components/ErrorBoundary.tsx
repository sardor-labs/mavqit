import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(): void {
    // Error captured cleanly without crashing the whole native process
  }

  private handleReset = () => {
    this.setState({ hasError: false });
  };

  render() {
    if (this.state.hasError) {
      return (
        <View style={styles.root}>
          <View style={styles.card}>
            <View style={styles.iconCircle}>
              <Ionicons name="shield-checkmark-outline" size={32} color="#E5B94C" />
            </View>
            <Text style={styles.title}>Kutilmagan xatolik yuz berdi</Text>
            <Text style={styles.subtitle}>
              Ilova ma‘lumotlaringiz xavfsiz saqlangan. Qayta urinish tugmasini bosing.
            </Text>
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={this.handleReset}
              style={styles.retryBtn}
            >
              <Ionicons name="refresh" size={18} color="#090A0D" />
              <Text style={styles.retryText}>Qayta urinish</Text>
            </TouchableOpacity>
          </View>
        </View>
      );
    }

    return this.props.children;
  }
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#030305',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 24,
  },
  card: {
    width: '100%',
    backgroundColor: '#0B0C10',
    borderRadius: 24,
    borderWidth: 1,
    borderColor: 'rgba(229, 185, 76, 0.28)',
    padding: 24,
    alignItems: 'center',
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: 'rgba(229, 185, 76, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
  title: {
    color: '#F8FAFC',
    fontSize: 18,
    fontWeight: '800',
    textAlign: 'center',
  },
  subtitle: {
    color: '#8E95A2',
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    marginTop: 6,
    marginBottom: 20,
  },
  retryBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: '#E5B94C',
    paddingHorizontal: 22,
    paddingVertical: 12,
    borderRadius: 99,
  },
  retryText: {
    color: '#090A0D',
    fontSize: 14.5,
    fontWeight: '800',
  },
});
