import { v4 as uuidv4 } from 'uuid';
import { MealPlan, DayOfWeek, MealSlot, PlannedMeal } from './models';
import { db } from './store';
import { validateWeekStart, validateDaySlot, validatePlannedMeal } from './validation';
import { NotFoundError } from './errors';

export function createMealPlan(weekStart: string): MealPlan {
  validateWeekStart(weekStart);
  const plan: MealPlan = { id: uuidv4(), weekStart, meals: {}, createdAt: new Date().toISOString() };
  db.mealPlans.set(plan.id, plan);
  return plan;
}

export function getMealPlan(id: string): MealPlan {
  const p = db.mealPlans.get(id);
  if (!p) throw new NotFoundError('MealPlan', id);
  return p;
}

export function listMealPlans(): MealPlan[] {
  return Array.from(db.mealPlans.values());
}

export function setMeal(planId: string, day: DayOfWeek, slot: MealSlot, meal: PlannedMeal): MealPlan {
  validateDaySlot(day, slot);
  validatePlannedMeal(meal);
  const plan = getMealPlan(planId);
  if (!plan.meals[day]) plan.meals[day] = {};
  plan.meals[day]![slot] = meal;
  return plan;
}

export function removeMeal(planId: string, day: DayOfWeek, slot: MealSlot): MealPlan {
  validateDaySlot(day, slot);
  const plan = getMealPlan(planId);
  delete plan.meals[day]?.[slot];
  return plan;
}
