import { Recipe, MealPlan, PlannedMeal, DayOfWeek, MealSlot } from './models';

function fail(msg: string): never {
  throw new Error(`ValidationError: ${msg}`);
}

const DAYS: DayOfWeek[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
const SLOTS: MealSlot[] = ['breakfast', 'lunch', 'dinner', 'snack'];

export function validateRecipe(r: Omit<Recipe, 'id' | 'createdAt'>): void {
  if (!r.name || typeof r.name !== 'string') fail('Recipe name must be a non-empty string');
  if (r.servings < 1) fail('Recipe servings must be >= 1');
  if (r.prepMinutes < 0) fail('Recipe prepMinutes must be >= 0');
  if (!Array.isArray(r.ingredients) || r.ingredients.length === 0) fail('Recipe ingredients must be a non-empty array');
  for (const ing of r.ingredients) {
    if (!ing.name) fail(`Ingredient name must be non-empty`);
    if (!ing.unit) fail(`Ingredient unit must be non-empty`);
    if (ing.quantity <= 0) fail(`Ingredient quantity must be > 0`);
  }
}

export function validateWeekStart(weekStart: string): void {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(weekStart)) fail('MealPlan weekStart must match YYYY-MM-DD');
}

export function validateDaySlot(day: DayOfWeek, slot: MealSlot): void {
  if (!DAYS.includes(day)) fail(`day must be one of ${DAYS.join('/')}`);
  if (!SLOTS.includes(slot)) fail(`slot must be one of ${SLOTS.join('/')}`);
}

export function validatePlannedMeal(meal: PlannedMeal): void {
  if (meal.servings < 1) fail('PlannedMeal servings must be >= 1');
}

export function validateChecked(checked: unknown): void {
  if (typeof checked !== 'boolean') fail('checked must be a boolean');
}
