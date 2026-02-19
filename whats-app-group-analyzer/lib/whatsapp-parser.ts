export interface ChatMessage {
  timestamp: Date;
  sender: string;
  content: string;
  isSystemMessage: boolean;
}

export interface UserStats {
  name: string;
  messageCount: number;
  wordCount: number;
  mediaCount: number;
  linkCount: number;
  avgMessageLength: number;
  emojiCount: number;
  emotionScores: EmotionScores;
  toxicityScore: number;
  spamScore: number;
}

export interface EmotionScores {
  joy: number;
  anger: number;
  sadness: number;
  fear: number;
  surprise: number;
  love: number;
  neutral: number;
}

export interface HourlyActivity {
  hour: number;
  count: number;
}

export interface DailyActivity {
  date: string;
  count: number;
}

export interface AnalysisResult {
  totalMessages: number;
  totalParticipants: number;
  totalWords: number;
  totalMedia: number;
  totalLinks: number;
  dateRange: { start: Date; end: Date };
  userStats: UserStats[];
  hourlyActivity: HourlyActivity[];
  dailyActivity: DailyActivity[];
  topEmojis: { emoji: string; count: number }[];
  overallEmotions: EmotionScores;
  healthScore: number;
  toxicityLevel: number;
  spamLevel: number;
  engagementScore: number;
  responseRate: number;
}

// WhatsApp chat export formats:
// [DD/MM/YYYY, HH:MM:SS] Sender: Message
// DD/MM/YYYY, HH:MM - Sender: Message
// [MM/DD/YY, HH:MM:SS AM/PM] Sender: Message
// MM/DD/YY, HH:MM AM/PM - Sender: Message

const MESSAGE_PATTERNS = [
  // [DD/MM/YYYY, HH:MM:SS] Sender: Message
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s*([^:]+):\s*(.*)/,
  // DD/MM/YYYY, HH:MM - Sender: Message
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*([^:]+):\s*(.*)/,
  // System messages with brackets
  /^\[(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\]\s*(.*)/,
  // System messages without brackets
  /^(\d{1,2}\/\d{1,2}\/\d{2,4}),?\s*(\d{1,2}:\d{2}(?::\d{2})?(?:\s*[APap][Mm])?)\s*-\s*(.*)/,
];

const SYSTEM_KEYWORDS = [
  "added", "removed", "left", "changed", "created group",
  "joined using", "security code changed", "messages and calls are end-to-end encrypted",
  "changed the subject", "changed this group", "changed the group",
  "you were added", "you joined"
];

function parseDate(dateStr: string, timeStr: string): Date {
  const cleanTime = timeStr.trim();
  const parts = dateStr.split("/");

  let day: number, month: number, year: number;

  if (parts.length === 3) {
    const p0 = parseInt(parts[0]);
    const p1 = parseInt(parts[1]);
    year = parseInt(parts[2]);

    // Heuristic: if first number > 12, it's DD/MM/YYYY
    if (p0 > 12) {
      day = p0;
      month = p1 - 1;
    } else if (p1 > 12) {
      // MM/DD/YYYY
      month = p0 - 1;
      day = p1;
    } else {
      // Default to DD/MM/YYYY (most common globally)
      day = p0;
      month = p1 - 1;
    }

    if (year < 100) year += 2000;
  } else {
    return new Date();
  }

  // Parse time
  let hours = 0, minutes = 0, seconds = 0;
  const timeMatch = cleanTime.match(/(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([APap][Mm])?/);
  if (timeMatch) {
    hours = parseInt(timeMatch[1]);
    minutes = parseInt(timeMatch[2]);
    seconds = timeMatch[3] ? parseInt(timeMatch[3]) : 0;
    if (timeMatch[4]) {
      const ampm = timeMatch[4].toUpperCase();
      if (ampm === "PM" && hours !== 12) hours += 12;
      if (ampm === "AM" && hours === 12) hours = 0;
    }
  }

  return new Date(year, month, day, hours, minutes, seconds);
}

function isSystemMessage(content: string): boolean {
  const lower = content.toLowerCase();
  return SYSTEM_KEYWORDS.some(keyword => lower.includes(keyword));
}

export function parseWhatsAppChat(text: string): ChatMessage[] {
  const lines = text.split("\n");
  const messages: ChatMessage[] = [];
  let currentMessage: ChatMessage | null = null;

  for (const line of lines) {
    if (!line.trim()) continue;

    let matched = false;

    // Try user message patterns first
    for (let i = 0; i < 2; i++) {
      const match = line.match(MESSAGE_PATTERNS[i]);
      if (match) {
        if (currentMessage) messages.push(currentMessage);
        const timestamp = parseDate(match[1], match[2]);
        const sender = match[3].trim();
        const content = match[4].trim();
        currentMessage = {
          timestamp,
          sender,
          content,
          isSystemMessage: false,
        };
        matched = true;
        break;
      }
    }

    if (!matched) {
      // Try system message patterns
      for (let i = 2; i < MESSAGE_PATTERNS.length; i++) {
        const match = line.match(MESSAGE_PATTERNS[i]);
        if (match) {
          if (currentMessage) messages.push(currentMessage);
          const timestamp = parseDate(match[1], match[2]);
          const content = match[3].trim();
          const isSys = isSystemMessage(content);
          
          if (isSys) {
            currentMessage = {
              timestamp,
              sender: "System",
              content,
              isSystemMessage: true,
            };
          } else {
            // Might be a user message with colon in the pattern
            const colonIdx = content.indexOf(":");
            if (colonIdx > 0) {
              currentMessage = {
                timestamp,
                sender: content.substring(0, colonIdx).trim(),
                content: content.substring(colonIdx + 1).trim(),
                isSystemMessage: false,
              };
            } else {
              currentMessage = {
                timestamp,
                sender: "System",
                content,
                isSystemMessage: true,
              };
            }
          }
          matched = true;
          break;
        }
      }
    }

    if (!matched && currentMessage) {
      // Continuation of previous message
      currentMessage.content += "\n" + line;
    }
  }

  if (currentMessage) messages.push(currentMessage);

  return messages.filter(m => !m.isSystemMessage);
}
