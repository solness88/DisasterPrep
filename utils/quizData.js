// Ten short preparedness-related quiz questions, shown one per day.
// Each has three options; correctIndex points to the correct one.
export const QUIZ_QUESTIONS = [
  {
    question: "If there's an earthquake while you're indoors, what should you do first?",
    options: ['Run outside immediately', 'Drop, cover, and hold on', 'Stand in a doorway'],
    correctIndex: 1,
    explanation: "Dropping, covering under sturdy furniture, and holding on protects you from falling objects, which cause most earthquake injuries indoors.",
  },
  {
    question: "How many days' worth of water should an emergency kit have per person?",
    options: ['1 day', '3 days', '7 days'],
    correctIndex: 1,
    explanation: 'Most guidance recommends at least 3 days of water per person as a baseline for an emergency kit.',
  },
  {
    question: 'If you smell gas after an emergency, what should you do?',
    options: ['Turn on a light to see better', 'Open windows and leave immediately', 'Search for the leak yourself'],
    correctIndex: 1,
    explanation: 'Electrical switches can spark and ignite gas. Ventilate if safe, and leave the area immediately instead.',
  },
  {
    question: "What's the safest place to be during a flood warning?",
    options: ['Basement', 'Ground floor', 'Higher ground or an upper floor'],
    correctIndex: 2,
    explanation: 'Water collects at the lowest points first, so higher ground or an upper floor is safest during flooding.',
  },
  {
    question: 'Which of these is NOT typically part of a basic emergency kit?',
    options: ['First aid supplies', 'Important documents', 'Fresh perishable food'],
    correctIndex: 2,
    explanation: 'Perishable food spoils quickly without refrigeration; kits should use non-perishable, long-lasting food instead.',
  },
  {
    question: 'If a fire alarm sounds, what should you do first?',
    options: ['Collect your belongings', 'Leave immediately via the nearest exit', 'Check what is happening'],
    correctIndex: 1,
    explanation: 'Every second matters in a fire — leave immediately rather than gathering belongings or investigating.',
  },
  {
    question: 'What is the main purpose of agreeing a "meeting point" with your household?',
    options: ['To save time cooking', 'To reunite safely if separated during an emergency', 'To plan holidays'],
    correctIndex: 1,
    explanation: 'A shared meeting point makes it much easier for a household to find each other if separated during an emergency.',
  },
  {
    question: 'During a severe weather warning, which of these is generally safest?',
    options: ['Driving through flooded roads', 'Staying informed and avoiding travel', 'Waiting outside to watch'],
    correctIndex: 1,
    explanation: 'Avoiding unnecessary travel and staying informed reduces risk far more than driving through flooded roads or going outside.',
  },
  {
    question: 'Why is it useful to know where your gas, water, and electricity shut-offs are?',
    options: ['To reduce your bills', 'To quickly prevent further damage in an emergency', "It isn't useful"],
    correctIndex: 1,
    explanation: 'Knowing shut-off locations lets you quickly stop a gas leak, flood, or electrical hazard from getting worse.',
  },
  {
    question: 'What should you do immediately after a strong earthquake, once shaking stops?',
    options: ['Check for injuries and hazards before moving', 'Immediately go back to sleep', 'Ignore it and continue as normal'],
    correctIndex: 0,
    explanation: 'Checking for injuries and hazards (gas leaks, damage, aftershocks) before moving around helps avoid further harm.',
  },
];