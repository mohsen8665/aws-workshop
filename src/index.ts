import { createRecipe, listRecipes } from './recipes';
import { createMealPlan, setMeal } from './mealPlans';
import { generateGroceryList, checkItem } from './groceryLists';

// ── Seed recipes ──────────────────────────────────────────────────────────────
const chickenRice = createRecipe({
  name: 'Chicken & Rice Bowl',
  servings: 2,
  prepMinutes: 25,
  tags: ['high-protein', 'meal-prep'],
  ingredients: [
    { name: 'chicken breast', quantity: 400, unit: 'g' },
    { name: 'white rice', quantity: 200, unit: 'g' },
    { name: 'broccoli', quantity: 150, unit: 'g' },
    { name: 'olive oil', quantity: 2, unit: 'tbsp' },
  ],
});

const oatmeal = createRecipe({
  name: 'Overnight Oats',
  servings: 1,
  prepMinutes: 5,
  tags: ['breakfast', 'quick'],
  ingredients: [
    { name: 'rolled oats', quantity: 80, unit: 'g' },
    { name: 'milk', quantity: 200, unit: 'ml' },
    { name: 'banana', quantity: 1, unit: 'piece' },
    { name: 'honey', quantity: 1, unit: 'tbsp' },
  ],
});

const pasta = createRecipe({
  name: 'Pasta Primavera',
  servings: 4,
  prepMinutes: 20,
  tags: ['vegetarian', 'quick'],
  ingredients: [
    { name: 'pasta', quantity: 400, unit: 'g' },
    { name: 'cherry tomatoes', quantity: 250, unit: 'g' },
    { name: 'zucchini', quantity: 200, unit: 'g' },
    { name: 'parmesan', quantity: 60, unit: 'g' },
    { name: 'olive oil', quantity: 3, unit: 'tbsp' },
  ],
});

// ── Seed a sample week ────────────────────────────────────────────────────────
const plan = createMealPlan('2026-05-25');

setMeal(plan.id, 'mon', 'breakfast', { recipeId: oatmeal.id, servings: 1 });
setMeal(plan.id, 'mon', 'lunch',     { recipeId: chickenRice.id, servings: 2 });
setMeal(plan.id, 'mon', 'dinner',    { recipeId: pasta.id, servings: 2 });

setMeal(plan.id, 'tue', 'breakfast', { recipeId: oatmeal.id, servings: 1 });
setMeal(plan.id, 'tue', 'lunch',     { recipeId: chickenRice.id, servings: 2 });
setMeal(plan.id, 'tue', 'dinner',    { recipeId: pasta.id, servings: 2 });

setMeal(plan.id, 'wed', 'breakfast', { recipeId: oatmeal.id, servings: 2 });
setMeal(plan.id, 'wed', 'lunch',     { recipeId: chickenRice.id, servings: 4 });

// ── Generate grocery list ─────────────────────────────────────────────────────
const groceryList = generateGroceryList(plan.id);

// ── Simulate checking off items ───────────────────────────────────────────────
checkItem(groceryList.id, 'rolled oats', true);
checkItem(groceryList.id, 'milk', true);

// ── Print summary ─────────────────────────────────────────────────────────────
console.log('\n=== MealPrep MVP ===\n');
console.log(`Recipes in library: ${listRecipes().length}`);
console.log(`Week of: ${plan.weekStart}`);
console.log(`\nGrocery list (${groceryList.items.length} items):`);
for (const item of groceryList.items) {
  const status = item.checked ? '✓' : '○';
  console.log(`  ${status} ${item.name}: ${item.totalQuantity.toFixed(1)} ${item.unit}`);
}
