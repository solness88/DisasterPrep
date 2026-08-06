import { Audio } from 'expo-av';

// Play celebration sound once, then unloads itself so it doesn't
// stay in memory. Failures (e.g. missing asset file) are caught and
// logged rather than crashing the app, this is because the animation
// should play even if the audio can't load for some reason.
export async function playCheerSound() {
  try {
    const { sound } = await Audio.Sound.createAsync(
      require('../assets/Cheering.mp3')
    );
    sound.setOnPlaybackStatusUpdate((status) => {
      if (status.didJustFinish) {
        sound.unloadAsync();
      }
    });
    await sound.playAsync();
  } catch (error) {
    console.log('Could not play celebration sound:', error.message);
  }
}