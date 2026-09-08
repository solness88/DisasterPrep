import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { getTodaysQuiz, recordQuizAnswer } from '../utils/quizStorage';
 
export default function DailyQuiz() {
  const [quiz, setQuiz] = useState(null);
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [answered, setAnswered] = useState(false);
 
  useEffect(() => {
    (async () => {
      const todaysQuiz = await getTodaysQuiz();
      setQuiz(todaysQuiz.question);
      setAnswered(todaysQuiz.answered);
      setSelectedIndex(todaysQuiz.selectedIndex);
    })();
  }, []);
 
  const handleSelect = async (index) => {
    if (answered) return; // Already answered today — options are locked.
    setSelectedIndex(index);
    setAnswered(true);
    await recordQuizAnswer(index);
  };
 
  if (!quiz) return null;
 
  return (
    <View style={styles.card}>
      <Text style={styles.title}>🧠 Daily Quiz</Text>
      <Text style={styles.question}>{quiz.question}</Text>
 
      {quiz.options.map((option, index) => {
        const isCorrect = index === quiz.correctIndex;
        const isSelected = index === selectedIndex;
 
        // Colour logic: once answered, show the correct answer in
        // green always, and the user's own wrong pick in red — so
        // right or wrong, they can see what the correct answer was.
        let optionStyle = styles.option;
        if (answered && isCorrect) optionStyle = [styles.option, styles.optionCorrect];
        else if (answered && isSelected && !isCorrect) optionStyle = [styles.option, styles.optionWrong];
 
        return (
          <TouchableOpacity
            key={index}
            style={optionStyle}
            onPress={() => handleSelect(index)}
            disabled={answered}
          >
            <Text style={styles.optionText}>{option}</Text>
          </TouchableOpacity>
        );
      })}
 
      {answered && (
        <Text style={styles.explanation}>
          {selectedIndex === quiz.correctIndex ? '✅ Correct! ' : '❌ Not quite. '}
          {quiz.explanation}
        </Text>
      )}
    </View>
  );
}
 
const styles = StyleSheet.create({
  card: {
    backgroundColor: 'white',
    marginHorizontal: 16,
    marginBottom: 12,
    padding: 16,
    borderRadius: 12,
    elevation: 1,
  },
  title: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 8 },
  question: { fontSize: 14, color: '#333', marginBottom: 12 },
  option: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  optionCorrect: { backgroundColor: '#d4f5dd' },
  optionWrong: { backgroundColor: '#fddede' },
  optionText: { fontSize: 13, color: '#333' },
  explanation: {
    fontSize: 12,
    color: '#666',
    marginTop: 4,
    lineHeight: 18,
  },
});