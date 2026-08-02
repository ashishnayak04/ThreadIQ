import type { StyleProfile } from '@prisma/client';

import type { AiStyleProfile } from '../ai/types.js';

/** Maps a stored style profile into the contract shape the AI service expects. */
export function toAiStyleProfile(profile: StyleProfile): AiStyleProfile {
  return {
    gender: profile.gender,
    ageGroup: profile.ageGroup,
    preferredStyles: profile.preferredStyles,
    favoriteColors: profile.favoriteColors,
    budget: profile.budget,
    occasionPreferences: profile.occasionPreferences,
    bodyType: profile.bodyType,
  };
}
