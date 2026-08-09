import React, { useEffect, useState } from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';
import * as Speech from 'expo-speech';

// A single, reusable "Read Aloud" button used on every screen for
// accessibility (older users or anyone who prefers listening over
// reading). Pass in the text that should be read for that screen.
export default function ReadAloudButton({ text, compact = false }) {
  const [isSpeaking, setIsSpeaking] = useState(false);

  // Stop speech if the screen unmounts (e.g. the person switches tabs
  // mid-sentence) so audio doesn't keep playing over a different screen.
  useEffect(() => {
    return () => {
      Speech.stop();
    };
  }, []);

  const handlePress = () => {
    if (isSpeaking) {
      Speech.stop();
      setIsSpeaking(false);
      return;
    }
    if (!text) return;

    setIsSpeaking(true);
    Speech.speak(text, {
      language: 'en-US',
      onDone: () => setIsSpeaking(false),
      onStopped: () => setIsSpeaking(false),
      onError: () => setIsSpeaking(false),
    });
  };

  if (compact) {
    return (
      <TouchableOpacity
        style={styles.compactButton}
        onPress={handlePress}
        accessibilityLabel={isSpeaking ? 'Stop reading aloud' : 'Read this screen aloud'}
      >
        <Text style={styles.compactText}>{isSpeaking ? '⏹️ Stop' : '🔊 Listen'}</Text>
      </TouchableOpacity>
    );
  }

  return (
    <TouchableOpacity
      style={styles.button}
      onPress={handlePress}
      accessibilityLabel={isSpeaking ? 'Stop reading aloud' : 'Read this screen aloud'}
    >
      <Text style={styles.icon}>{isSpeaking ? '⏹️' : '🔊'}</Text>
      <Text style={styles.label}>{isSpeaking ? 'Stop Reading' : 'Read Aloud'}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#333333',
    marginHorizontal: 16,
    marginVertical: 8,
    paddingVertical: 16,
    borderRadius: 12,
  },
  icon: { fontSize: 24, marginRight: 10 },
  label: { color: 'white', fontSize: 17, fontWeight: 'bold' },
  compactButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 18,
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  compactText: { fontSize: 13, fontWeight: 'bold', color: 'white' },
});