/**
 * Contract between the Node.js backend and the Python AI service.
 *
 * The Node backend owns all business state; it sends only the context the AI
 * service needs to generate a personalized recommendation. The AI service is
 * free to evolve its prompt engineering and provider logic without touching
 * business entities.
 */

export interface AiStyleProfile {
  gender: string;
  ageGroup: string;
  preferredStyles: string[];
  favoriteColors: string[];
  budget: string;
  occasionPreferences: string[];
  bodyType: string | null;
}

export interface AiContextMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface AiGenerateRequest {
  message: string;
  context: {
    sessionId: string;
    sessionTitle: string;
    styleProfile: AiStyleProfile | null;
    recentMessages: AiContextMessage[];
  };
  options?: {
    temperature?: number;
    maxTokens?: number;
  };
}

/**
 * JSON-serializable value used for AI payloads and persisted Prisma JSON
 * fields, so AI output can be stored without unsafe casts.
 */
export type AiJsonValue =
  string | number | boolean | null | AiJsonValue[] | { [key: string]: AiJsonValue };

export interface AiOutfitItem {
  name: string;
  category: string;
  description: string;
  suggestedColor: string | null;
  occasion: string | null;
  [key: string]: AiJsonValue;
}

export interface AiRecommendationStructured {
  type: string;
  title: string;
  summary: string | null;
  occasion: string | null;
  budgetEstimate: string | null;
  outfitItems: AiOutfitItem[];
}

export interface AiGenerateResponse {
  content: string;
  structured: AiRecommendationStructured | null;
  meta?: { [key: string]: AiJsonValue };
}
