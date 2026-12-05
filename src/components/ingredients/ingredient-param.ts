/**
 * The query parameter carrying the open ingredient's slug on `/ingredients`.
 *
 * Its own module, not an export of `<IngredientExplorer>`: that file is
 * `"use client"`, and a Server Component (the collection posters) importing a
 * value from it would receive a client reference, not the string.
 */
export const INGREDIENT_PARAM = "ingredient";
