import React, { useEffect, useRef, useState } from 'react';
import { View, Text,StyleSheet, Animated, Dimensions } from 'react-native';

const { width: SCREEN_WIDTH, height: SCREEN_HEIGHT } = Dimensions.get('window');

const COLORS = ['#ff4444', '#ffaa00', '#ffee00', '#44cc44', '#4488ff', '#cc44ff', '#ff44aa'];
const PARTICLES_PER_BURST = 14;

// One "burst" = a ring of coloured particles exploding outward from a
// single point and fading out, this represents a firework shell.
function Burst({ originX, originY, delay, onDone }) {
  const particles = useRef(
    Array.from({ length: PARTICLES_PER_BURST }, () => new Animated.Value(0))
  ).current;

  useEffect(() => {
    const animations = particles.map((value) =>
      Animated.timing(value, {
        toValue: 1,
        duration: 900,
        delay,
        useNativeDriver: true,
      })
    );
    Animated.stagger(10, animations).start(({ finished }) => {
      if (finished) onDone?.();
    });
  }, []);

  return (
    <>
      {particles.map((value, i) => {
        const angle = (i / PARTICLES_PER_BURST) * 2 * Math.PI;
        const distance = 70 + Math.random() * 40;
        const dx = Math.cos(angle) * distance;
        const dy = Math.sin(angle) * distance;

        const translateX = value.interpolate({ inputRange: [0, 1], outputRange: [0, dx] });
        const translateY = value.interpolate({ inputRange: [0, 1], outputRange: [0, dy] });
        const opacity = value.interpolate({ inputRange: [0, 0.7, 1], outputRange: [1, 1, 0] });
        const scale = value.interpolate({ inputRange: [0, 1], outputRange: [1, 0.3] });

        return (
          <Animated.View
            key={i}
            style={[
              styles.particle,
              {
                left: originX,
                top: originY,
                backgroundColor: COLORS[i % COLORS.length],
                opacity,
                transform: [{ translateX }, { translateY }, { scale }],
              },
            ]}
          />
        );
      })}
    </>
  );
}

// Full-screen celebration overlay: a few staggered firework bursts,
// then it unmounts itself via onFinished. Meant to fire once, the
// moment the preparedness checklist reaches 100%.
export default function FireworksOverlay({ visible, onFinished, message = 'Mission Accomplished!' }) {
  const [burstsDone, setBurstsDone] = useState(0);
  const messageOpacity = useRef(new Animated.Value(0)).current;
  const messageScale = useRef(new Animated.Value(0.6)).current;

  const bursts = [
    { x: SCREEN_WIDTH * 0.2, y: SCREEN_HEIGHT * 0.28, delay: 0 },
    { x: SCREEN_WIDTH * 0.75, y: SCREEN_HEIGHT * 0.2, delay: 150 },
    { x: SCREEN_WIDTH * 0.5, y: SCREEN_HEIGHT * 0.38, delay: 300 },
    { x: SCREEN_WIDTH * 0.35, y: SCREEN_HEIGHT * 0.5, delay: 450 },
    { x: SCREEN_WIDTH * 0.65, y: SCREEN_HEIGHT * 0.55, delay: 600 },
  ];

  useEffect(() => {
    if (visible) {
      setBurstsDone(0);
      messageOpacity.setValue(0);
      messageScale.setValue(0.6);
      Animated.sequence([
        Animated.delay(150),
        Animated.parallel([
          Animated.timing(messageOpacity, { toValue: 1, duration: 400, useNativeDriver: true }),
          Animated.spring(messageScale, { toValue: 1, friction: 5, useNativeDriver: true }),
        ]),
      ]).start();
    }
  }, [visible]);

  useEffect(() => {
    if (visible && burstsDone >= bursts.length) {
      const timer = setTimeout(() => onFinished?.(), 2200);
      return () => clearTimeout(timer);
    }
  }, [burstsDone, visible]);

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="none">
      {bursts.map((b, i) => (
        <Burst
          key={i}
          originX={b.x}
          originY={b.y}
          delay={b.delay}
          onDone={() => setBurstsDone((n) => n + 1)}
        />
      ))}
      <Animated.View
        style={[
          styles.messageBox,
          { opacity: messageOpacity, transform: [{ scale: messageScale }] },
        ]}
      >
        <Text style={styles.messageText}>{message}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFillObject,
    zIndex: 999,
  },
  particle: {
    position: 'absolute',
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  messageBox: {
    position: 'absolute',
    left: 24,
    right: 24,
    top: '42%',
    backgroundColor: 'rgba(0,0,0,0.75)',
    borderRadius: 16,
    paddingVertical: 28,
    paddingHorizontal: 20,
    alignItems: 'center',
  },
  messageText: {
    color: 'white',
    fontSize: 26,
    fontWeight: 'bold',
    textAlign: 'center',
  },
});