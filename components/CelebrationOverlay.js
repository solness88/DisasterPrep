import React, { useEffect, useState, useRef } from 'react';
import { View, Text, StyleSheet } from 'react-native';

// Simple celebration overlay: a centred message box with the three
// category badges, visible for a few seconds, then fading out.
// Deliberately avoids the Animated API, which was found not to
// render reliably in this Expo/React Native setup — the fade here is
// done by hand, updating a plain state value on a timer instead.
const BADGE_ICONS = ['🏅', '🥇', '🎖️'];

const VISIBLE_MS = 5000; // how long to stay fully visible
const FADE_MS = 1000;    // how long the fade-out takes
const FADE_STEP_MS = 50; // how often the fade updates

export default function CelebrationOverlay({ visible, onFinished, message = 'Mission Accomplished!' }) {
  const [opacity, setOpacity] = useState(1);
  const fadeIntervalRef = useRef(null);

  useEffect(() => {
    if (!visible) return;

    setOpacity(1);

    const visibleTimer = setTimeout(() => {
      // Start fading: reduce opacity a little every FADE_STEP_MS,
      // until it reaches 0, then tell the parent we're done.
      const steps = FADE_MS / FADE_STEP_MS;
      let currentStep = 0;
      fadeIntervalRef.current = setInterval(() => {
        currentStep += 1;
        const nextOpacity = Math.max(0, 1 - currentStep / steps);
        setOpacity(nextOpacity);
        if (currentStep >= steps) {
          clearInterval(fadeIntervalRef.current);
          onFinished?.();
        }
      }, FADE_STEP_MS);
    }, VISIBLE_MS);

    return () => {
      clearTimeout(visibleTimer);
      if (fadeIntervalRef.current) clearInterval(fadeIntervalRef.current);
    };
  }, [visible]);

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      <View style={[styles.messageBox, { opacity }]}>
        <Text style={styles.messageText}>{message}</Text>
        <View style={styles.badgeRow}>
          {BADGE_ICONS.map((icon, i) => (
            <Text key={i} style={styles.badgeIcon}>{icon}</Text>
          ))}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 999,
    elevation: 999,
  },
  messageBox: {
    position: 'absolute',
    top: '50%',
    left: 24,
    right: 24,
    marginTop: -90, // roughly half the box's height, to centre it vertically
    backgroundColor: 'rgba(0,0,0,0.8)',
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 24,
    alignItems: 'center',
  },
  messageText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  badgeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginTop: 16,
  },
  badgeIcon: {
    fontSize: 40,
    marginHorizontal: 10,
  },
});