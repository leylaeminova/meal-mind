export interface UserProfile {
  dietary_style?: string;
  allergies?: string[];
  custom_allergies?: string[];
  disliked_ingredients?: string[];
  cooking_time_weekday?: number;
  skill_level?: string;
  kitchen_equipment?: string[];
  nutritional_goals?: string[];
}

export function completenessScore(profile: UserProfile): number {
  let score = 0;
  if (profile.dietary_style) score += 25;
  if (profile.allergies !== undefined) score += 15;
  if ((profile.disliked_ingredients || []).length) score += 15;
  if (profile.cooking_time_weekday) score += 15;
  if (profile.skill_level) score += 10;
  if ((profile.kitchen_equipment || []).length) score += 10;
  if ((profile.nutritional_goals || []).length) score += 10;
  return score;
}
