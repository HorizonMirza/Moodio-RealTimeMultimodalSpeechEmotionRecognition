export const EMOTION_KEYS = ['Happy', 'Sad', 'Angry', 'Neutral'];

/**
 * Automatic fallback script used ONLY when the live FastAPI inference server is offline.
 */
export const LIVE_SIMULATION_SCRIPT = [
  {
    speaker: 'USER',
    emotion: 'Neutral',
    confidence: 0.81,
    probabilities: { Happy: 10, Sad: 4, Angry: 5, Neutral: 81 },
    text: 'Hello, I would like to check the status of order #ID-9042 for delivery today.',
  },
  {
    speaker: 'USER',
    emotion: 'Happy',
    confidence: 0.84,
    probabilities: { Happy: 84, Sad: 2, Angry: 2, Neutral: 12 },
    text: 'My package arrived earlier than expected, thank you so much for the fast update!',
  },
  {
    speaker: 'USER',
    emotion: 'Sad',
    confidence: 0.76,
    probabilities: { Happy: 4, Sad: 76, Angry: 6, Neutral: 14 },
    text: 'I am a bit disappointed because my member discount voucher failed at checkout yesterday.',
  },
  {
    speaker: 'USER',
    emotion: 'Angry',
    confidence: 0.91,
    probabilities: { Happy: 1, Sad: 3, Angry: 91, Neutral: 5 },
    text: 'I have called three times already and my refund has still not arrived! Please resolve this today!',
  },
  {
    speaker: 'USER',
    emotion: 'Neutral',
    confidence: 0.83,
    probabilities: { Happy: 9, Sad: 4, Angry: 4, Neutral: 83 },
    text: 'Alright, I will wait for the confirmation email within the next hour.',
  },
  {
    speaker: 'USER',
    emotion: 'Happy',
    confidence: 0.86,
    probabilities: { Happy: 86, Sad: 2, Angry: 2, Neutral: 10 },
    text: 'Great, thank you for handling that right away, I really appreciate the quick resolution.',
  },
];
