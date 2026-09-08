import AsyncStorage from '@react-native-async-storage/async-storage';
import { QUIZ_QUESTIONS } from './quizData';
 
const STORAGE_KEY = 'disasterprep_daily_quiz';
 
function todayString() {
  // YYYY-MM-DD in the device's local time, so the quiz changes at
  // local midnight rather than UTC midnight.
  const now = new Date();
  return `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
}
 
// Returns today's quiz state: which question to show, and whether it
// has already been answered (and if so, what was selected). Picks a
// new random question the first time this is called on a given day,
// then keeps returning the same one for the rest of that day.
export async function getTodaysQuiz() {
  const today = todayString();
 
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (raw) {
      const saved = JSON.parse(raw);
      if (saved.date === today) {
        return {
          question: QUIZ_QUESTIONS[saved.questionIndex],
          answered: saved.answered,
          selectedIndex: saved.selectedIndex,
        };
      }
    }
  } catch (error) {
    console.log('Failed to load daily quiz state:', error.message);
  }
 
  // No saved state for today — pick a new random question.
  const questionIndex = Math.floor(Math.random() * QUIZ_QUESTIONS.length);
  const freshState = { date: today, questionIndex, answered: false, selectedIndex: null };
  try {
    await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(freshState));
  } catch (error) {
    console.log('Failed to save daily quiz state:', error.message);
  }
  return {
    question: QUIZ_QUESTIONS[questionIndex],
    answered: false,
    selectedIndex: null,
  };
}
 
// Records the user's answer for today's quiz, so re-opening the
// screen (or the app) later the same day shows the result already
// answered, rather than letting them answer again.
export async function recordQuizAnswer(selectedIndex) {
  const today = todayString();
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    const saved = raw ? JSON.parse(raw) : null;
    if (saved && saved.date === today) {
      const updated = { ...saved, answered: true, selectedIndex };
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    }
  } catch (error) {
    console.log('Failed to record quiz answer:', error.message);
  }
}