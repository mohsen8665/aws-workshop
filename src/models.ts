/**
 * @description A single ingredient with name, quantity, and unit of measure.
 * @property {string} name - Ingredient name.
 * @property {number} quantity - Amount of the ingredient.
 * @property {string} unit - Unit of measure (e.g. "g", "cup").
 */
export interface Ingredient {
  name: string;
  quantity: number;
  unit: string;
}

/**
 * @description A recipe with ingredients, prep time, and metadata.
 * @property {string} id - Unique recipe identifier.
 * @property {string} name - Recipe name.
 * @property {number} servings - Base serving size the recipe yields.
 * @property {Ingredient[]} ingredients - List of ingredients.
 * @property {number} prepMinutes - Preparation time in minutes.
 * @property {string[]} tags - Categorisation tags.
 * @property {string} createdAt - ISO timestamp of creation.
 */
export interface Recipe {
  id: string;
  name: string;
  servings: number;          // base serving size
  ingredients: Ingredient[];
  prepMinutes: number;
  tags: string[];
  createdAt: string;
}

/** @description Abbreviated day-of-week identifier. */
export type DayOfWeek = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

/** @description Named meal slot within a day. */
export type MealSlot = 'breakfast' | 'lunch' | 'dinner' | 'snack';

/**
 * @description A recipe assigned to a meal slot with a desired serving count.
 * @property {string} recipeId - ID of the referenced recipe.
 * @property {number} servings - Desired servings, may differ from the recipe base.
 */
export interface PlannedMeal {
  recipeId: string;
  servings: number;          // desired servings (may differ from recipe base)
}

/**
 * @description A weekly meal plan mapping days and slots to planned meals.
 * @property {string} id - Unique meal plan identifier.
 * @property {string} weekStart - ISO date of the Monday that starts the week.
 * @property {Partial<Record<DayOfWeek, Partial<Record<MealSlot, PlannedMeal>>>>} meals - Sparse map of day → slot → planned meal.
 * @property {string} createdAt - ISO timestamp of creation.
 */
export interface MealPlan {
  id: string;
  weekStart: string;         // ISO date of Monday
  meals: Partial<Record<DayOfWeek, Partial<Record<MealSlot, PlannedMeal>>>>;
  createdAt: string;
}

/**
 * @description A single line item in a grocery list.
 * @property {string} name - Ingredient name.
 * @property {string} unit - Unit of measure.
 * @property {number} totalQuantity - Aggregated quantity needed.
 * @property {boolean} checked - Whether the item has been checked off.
 */
export interface GroceryItem {
  name: string;
  unit: string;
  totalQuantity: number;
  checked: boolean;
}

/**
 * @description A generated grocery list derived from a meal plan.
 * @property {string} id - Unique grocery list identifier.
 * @property {string} mealPlanId - ID of the meal plan this list was generated from.
 * @property {GroceryItem[]} items - Aggregated grocery items.
 * @property {string} generatedAt - ISO timestamp of generation.
 */
export interface GroceryList {
  id: string;
  mealPlanId: string;
  items: GroceryItem[];
  generatedAt: string;
}
