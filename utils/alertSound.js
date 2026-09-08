import { createAudioPlayer } from 'expo-audio';
 
// Created once, when this module first loads, instead of every time
// an alert is sent — creating a fresh player each time was found to
// introduce a noticeable (about 1s) delay, because it has to load and
// decode the audio file from scratch each time.
const player = createAudioPlayer(require('../assets/Ping.mp3'));
 
export function playAlertPing() {
  try {
    // expo-audio doesn't auto-reset position after playback finishes,
    // it must be seeked back to the start before playing again
    player.seekTo(0);
    player.play();
  } catch (error) {
    console.log('Could not play alert ping sound:', error.message);
  }
}
 