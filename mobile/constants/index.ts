export const DIETARY_STYLES = [
  { id: 'omnivore', label: 'Omnivore', icon: '🍴', description: 'No dietary restrictions' },
  { id: 'flexitarian', label: 'Flexitarian', icon: '🥗', description: 'Mostly plant-based, occasionally meat' },
  { id: 'pescatarian', label: 'Pescatarian', icon: '🐟', description: 'No meat, fish/seafood allowed' },
  { id: 'vegetarian', label: 'Vegetarian', icon: '🌿', description: 'No meat or fish' },
  { id: 'vegan', label: 'Vegan', icon: '🌱', description: 'No animal products' },
  { id: 'custom', label: 'Custom', icon: '✏️', description: 'Define your own rules' },
];

export const ALLERGIES = [
  'Gluten / Wheat', 'Dairy / Lactose', 'Eggs', 'Peanuts',
  'Tree nuts', 'Soy / Soya', 'Shellfish', 'Fish', 'Sesame',
  'Sulphites', 'Mustard', 'Celery', 'Lupin', 'Molluscs',
];

export const NUTRITIONAL_GOALS = [
  { id: 'high_protein', label: 'High Protein' },
  { id: 'low_carb', label: 'Low Carb' },
  { id: 'weight_management', label: 'Weight Management' },
  { id: 'iron_rich', label: 'Iron-Rich' },
  { id: 'high_fibre', label: 'High Fibre' },
  { id: 'low_sodium', label: 'Low Sodium' },
  { id: 'gut_health', label: 'Gut Health' },
];

export const KITCHEN_EQUIPMENT = [
  { id: 'oven', label: 'Oven' },
  { id: 'hob', label: 'Hob' },
  { id: 'air_fryer', label: 'Air Fryer' },
  { id: 'slow_cooker', label: 'Slow Cooker' },
  { id: 'blender', label: 'Blender' },
  { id: 'instant_pot', label: 'Instant Pot' },
];

export const COOKING_TIME_OPTIONS = [10, 20, 30, 45, 60];
export const WEEKEND_COOKING_TIME_OPTIONS = [20, 45, 60, 90, 120];
export const SKILL_LEVELS = ['beginner', 'intermediate', 'confident'] as const;

export const DAYS_OF_WEEK = [
  { id: 'monday', label: 'Mon' },
  { id: 'tuesday', label: 'Tue' },
  { id: 'wednesday', label: 'Wed' },
  { id: 'thursday', label: 'Thu' },
  { id: 'friday', label: 'Fri' },
  { id: 'saturday', label: 'Sat' },
  { id: 'sunday', label: 'Sun' },
];

export const COLORS = {
  primary: '#2D6A4F',
  primaryLight: '#52B788',
  danger: '#E53E3E',
  warning: '#DD6B20',
  background: '#F7F7F5',
  card: '#FFFFFF',
  text: '#1A1A1A',
  muted: '#666666',
  border: '#E5E5E5',
};
