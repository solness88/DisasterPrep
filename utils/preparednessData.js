// Shared data source for the Preparedness checklist and badge system.
// Kept separate from the screen component so both PreparednessScreen
// and HomeScreen (for the progress score) can read the same structure.

export const CATEGORIES = [
  {
    key: 'home',
    title: 'Home Readiness',
    icon: '🏠',
    badgeIcon: '🏅',
    items: [
      { id: 'home_1', label: 'Locate gas, water and electricity shut-off points' },
      { id: 'home_2', label: 'Test smoke alarms' },
      { id: 'home_3', label: 'Secure heavy furniture and shelving' },
    ],
  },
  {
    key: 'kit',
    title: 'Emergency Kit',
    icon: '🎒',
    badgeIcon: '🥇',
    items: [
      { id: 'kit_1', label: 'Store 3 days of water per person' },
      { id: 'kit_2', label: 'Assemble a first aid kit' },
      { id: 'kit_3', label: 'Keep copies of important documents' },
    ],
  },
  {
    key: 'evacuation',
    title: 'Evacuation Planning',
    icon: '🚪',
    badgeIcon: '🎖️',
    items: [
      { id: 'evac_1', label: 'Identify your nearest shelter' },
      { id: 'evac_2', label: 'Plan two evacuation routes' },
      { id: 'evac_3', label: 'Agree a meeting point with your household' },
    ],
  },
];

export function getAllItemIds() {
  return CATEGORIES.flatMap((cat) => cat.items.map((item) => item.id));
}

export function isCategoryComplete(category, completedIds) {
  return category.items.every((item) => completedIds.includes(item.id));
}

export function calculateProgress(completedIds) {
  const total = getAllItemIds().length;
  if (total === 0) return 0;
  return Math.round((completedIds.length / total) * 100);
}