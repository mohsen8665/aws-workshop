import { v4 as uuidv4 } from 'uuid';
import { Recipe } from './models';
import { db } from './store';
import { validateRecipe } from './validation';
import { NotFoundError } from './errors';

export function createRecipe(input: Omit<Recipe, 'id' | 'createdAt'>): Recipe {
  validateRecipe(input);
  const recipe: Recipe = { ...input, id: uuidv4(), createdAt: new Date().toISOString() };
  db.recipes.set(recipe.id, recipe);
  return recipe;
}

export function getRecipe(id: string): Recipe {
  const r = db.recipes.get(id);
  if (!r) throw new NotFoundError('Recipe', id);
  return r;
}

export function listRecipes(): Recipe[] {
  return Array.from(db.recipes.values());
}

export function updateRecipe(id: string, patch: Partial<Omit<Recipe, 'id' | 'createdAt'>>): Recipe {
  const r = getRecipe(id);
  const updated = { ...r, ...patch };
  validateRecipe(updated);
  db.recipes.set(id, updated);
  return updated;
}

export function deleteRecipe(id: string): void {
  if (!db.recipes.delete(id)) throw new NotFoundError('Recipe', id);
}
