import type { Routes } from "@angular/router";

export const routes: Routes = [
  { path: "", loadComponent: () => import("./pages/wallets/wallets.component").then((m) => m.WalletsComponent) },
  { path: "categories", loadComponent: () => import("./pages/categories/categories.component").then((m) => m.CategoriesComponent) },
  { path: "habits", loadComponent: () => import("./pages/habits/habits.component").then((m) => m.HabitsComponent) },
  { path: "todos", loadComponent: () => import("./pages/todos/todos.component").then((m) => m.TodosComponent) },
];
