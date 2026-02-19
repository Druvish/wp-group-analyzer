export function analyzeSentiment(messages: string[]) {
  let pos = 0, neg = 0, neu = 0;

  messages.forEach(msg => {
    const lower = msg.toLowerCase();

    if (lower.includes("good") || lower.includes("nice") || lower.includes("happy")) {
      pos++;
    } else if (lower.includes("bad") || lower.includes("hate") || lower.includes("angry")) {
      neg++;
    } else {
      neu++;
    }
  });

  const total = messages.length;

  return {
    positive: pos,
    negative: neg,
    neutral: neu,
    total
  };
}
