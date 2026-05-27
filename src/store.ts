import { Recipe, MealPlan, GroceryList } from './models';

export const db = {
  recipes: new Map<string, Recipe>(),
  mealPlans: new Map<string, MealPlan>(),
  groceryLists: new Map<string, GroceryList>(),
};
