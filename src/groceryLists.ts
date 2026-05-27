import { v4 as uuidv4 } from 'uuid';
import { GroceryList, GroceryItem } from './models';
import { db } from './store';
import { getMealPlan } from './mealPlans';
import { getRecipe } from './recipes';
import { NotFoundError } from './errors';
import { validateChecked } from './validation';

/**
 * @description Generates a grocery list by aggregating scaled ingredients from all meals in a plan.
 * @param {string} mealPlanId - The ID of the meal plan to generate the list from.
 * @returns {GroceryList} The generated and persisted grocery list.
 * @throws {Error} If the meal plan or any referenced recipe does not exist.
 */
export function generateGroceryList(mealPlanId: string): GroceryList {
  const plan = getMealPlan(mealPlanId);
  // Aggregate ingredients across all planned meals, scaling by serving ratio
  const totals = new Map<string, GroceryItem>();

  for (const dayMeals of Object.values(plan.meals)) {
    for (const planned of Object.values(dayMeals ?? {})) {
      if (!planned) continue;
      const recipe = getRecipe(planned.recipeId);
      const scale = planned.servings / recipe.servings;
      for (const ing of recipe.ingredients) {
        const key = `${ing.name}::${ing.unit}`;
        const existing = totals.get(key);
        if (existing) {
          existing.totalQuantity += ing.quantity * scale;
        } else {
          totals.set(key, { name: ing.name, unit: ing.unit, totalQuantity: ing.quantity * scale, checked: false });
        }
      }
    }
  }

  const list: GroceryList = {
    id: uuidv4(),
    mealPlanId,
    items: Array.from(totals.values()),
    generatedAt: new Date().toISOString(),
  };
  db.groceryLists.set(list.id, list);
  return list;
}

/**
 * @description Retrieves a grocery list by its ID.
 * @param {string} id - The grocery list ID to look up.
 * @returns {GroceryList} The matching grocery list.
 * @throws {Error} If no grocery list with the given ID exists.
 */
export function getGroceryList(id: string): GroceryList {
  const g = db.groceryLists.get(id);
  if (!g) throw new NotFoundError('GroceryList', id);
  return g;
}

/**
 * @description Sets the checked state of a named item in a grocery list.
 * @param {string} listId - The ID of the grocery list to update.
 * @param {string} itemName - The name of the item to check or uncheck.
 * @param {boolean} checked - The desired checked state.
 * @returns {GroceryList} The updated grocery list.
 * @throws {Error} If the grocery list or the named item does not exist.
 */
export function checkItem(listId: string, itemName: string, checked: boolean): GroceryList {
  validateChecked(checked);
  const list = getGroceryList(listId);
  const item = list.items.find(i => i.name === itemName);
  if (!item) throw new NotFoundError('Item', itemName);
  item.checked = checked;
  return list;
}

/**
 * @description Unchecks all items in a grocery list.
 * @param {string} listId - The ID of the grocery list to reset.
 * @returns {GroceryList} The updated grocery list with all items unchecked.
 * @throws {Error} If no grocery list with the given ID exists.
 */
export function resetChecks(listId: string): GroceryList {
  const list = getGroceryList(listId);
  list.items.forEach(i => { i.checked = false; });
  return list;
}
