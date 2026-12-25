/** Add an entry to the top of the list, or update it in place while keeping its start time. */
export function upsertEntry(entries, entry) {
  if (!entries.some((item) => item.id === entry.id)) return [entry, ...entries];
  return entries.map((item) =>
    item.id === entry.id ? { ...entry, timestamp: item.timestamp } : item
  );
}

export function countEmotions(entries) {
  const counts = { Happy: 0, Sad: 0, Angry: 0, Neutral: 0 };
  entries.forEach(({ emotion }) => {
    counts[emotion] = (counts[emotion] || 0) + 1;
  });
  return counts;
}
