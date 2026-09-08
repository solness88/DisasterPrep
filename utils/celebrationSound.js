import { createAudioPlayer } from 'expo-audio';
 
// Created once, at module load, for the same reason as alertSound.js
// — creating a fresh player on every celebration was found to add a
// noticeable delay before the sound actually played.
const player = createAudioPlayer(require('../assets/Cheering.mp3'));
 
export function playCheerSound() {
  try {
    player.seekTo(0);
    player.play();
  } catch (error) {
    console.log('Could not play celebration sound:', error.message);
  }
}
 