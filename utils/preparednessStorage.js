import AsyncStorage from '@react-native-async-storage/async-storage';

const STORAGE_KEY = 'disasterprep_completed_items';

// Returns an array of completed item ids. Returns [] if nothing is stored yet
// or if reading fails, so callers never have to handle a null/undefined case.
export async function loadCompletedItems() {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch (error) {
    console.log('Failed to load preparedness progress:', error);
    return [];
  }
}

export async function saveCompletedItems(completedIds) {
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(completedIds));
  } catch (error) {
    console.log('Failed to save preparedness progress:', error);
  }
}

// Toggles a single item id in storage and returns the updated array,
// so the caller can update its own state with the result directly.
export async function toggleItemCompletion(itemId) {
  const current = await loadCompletedItems();
  const updated = current.includes(itemId)
    ? current.filter((id) => id !== itemId)
    : [...current, itemId];
  await saveCompletedItems(updated);
  return updated;
}