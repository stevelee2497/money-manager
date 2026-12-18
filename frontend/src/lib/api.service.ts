import { HttpClient } from "@angular/common/http";
import { Injectable, inject } from "@angular/core";
import type { Category, CategoryInput, Created, Deleted, Habit, HabitInput, IconInput, IconItem, Paged, Quote, TemplateTransaction, TemplateTransactionInput, Todo, TodoInput, Transaction, TransactionInput, TransactionQuery, TransactionSummary, TransferInput, WalletInput, WalletsResponse } from "./types";

const query = (params: Record<string, string | number | string[] | undefined>) => {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === "") continue;
    for (const v of Array.isArray(value) ? value : [value]) search.append(key, String(v));
  }
  const text = search.toString();
  return text ? `?${text}` : "";
};

/** Typed API client. Paths are relative to `/api`; the interceptors in `http.ts` add the base URL and the Auth0 token, and toast failures. */
@Injectable({ providedIn: "root" })
export class Api {
  private readonly http = inject(HttpClient);

  getWallets = () => this.http.get<WalletsResponse>("/wallets");
  createWallet = (body: WalletInput) => this.http.post<Created>("/wallets", body);
  updateWallet = (id: string, body: Partial<Pick<WalletInput, "name" | "icon">>) => this.http.patch<Created>(`/wallets/${id}`, body);
  configureWallet = (id: string, currency: string) => this.http.put<Created>(`/wallets/${id}/config`, { currency });
  deleteWallet = (id: string) => this.http.delete<Deleted>(`/wallets/${id}`);

  getCategories = () => this.http.get<Category[]>("/categories");
  createCategory = (body: CategoryInput) => this.http.post<Created>("/categories", body);
  updateCategory = (id: string, body: Partial<Pick<CategoryInput, "name" | "icon">>) => this.http.patch<Created>(`/categories/${id}`, body);
  deleteCategory = (id: string) => this.http.delete<Deleted>(`/categories/${id}`);

  getTransactions = (q: TransactionQuery) => this.http.get<Paged<Transaction>>(`/transactions${query({ ...q })}`);
  getSummary = (q: { walletIds?: string[]; dateFrom?: string; dateTo?: string }) => this.http.get<TransactionSummary>(`/transactions/summary${query({ ...q })}`);
  createTransaction = (body: TransactionInput) => this.http.post<Created>("/transactions", body);
  getTemplateTransactions = () => this.http.get<TemplateTransaction[]>("/template-transactions");
  createTemplateTransaction = (body: TemplateTransactionInput) => this.http.post<Created>("/template-transactions", body);
  deleteTemplateTransaction = (id: string) => this.http.delete<Deleted>(`/template-transactions/${id}`);
  updateTransaction = (id: string, body: Partial<TransactionInput>) => this.http.patch<Created>(`/transactions/${id}`, body);
  deleteTransaction = (id: string) => this.http.delete<Deleted>(`/transactions/${id}`);
  createTransfer = (body: TransferInput) => this.http.post<Created>("/transfers", body);
  updateTransfer = (id: string, body: TransferInput) => this.http.patch<Created>(`/transfers/${id}`, body);

  getHabits = (date: string) => this.http.get<Habit[]>(`/habits${query({ date })}`);
  createHabit = (body: HabitInput) => this.http.post<Created>("/habits", body);
  updateHabit = (id: string, body: Partial<HabitInput>) => this.http.patch<Created>(`/habits/${id}`, body);
  reorderHabits = (ids: string[]) => this.http.put<Deleted>("/habits/order", { ids });
  deleteHabit = (id: string) => this.http.delete<Deleted>(`/habits/${id}`);
  logHabit = (id: string, date: string) => this.http.post<Habit>(`/habits/${id}/logs`, { date });
  getTodos = () => this.http.get<Todo[]>("/todos");
  createTodo = (body: TodoInput) => this.http.post<Created>("/todos", body);
  updateTodo = (id: string, body: Partial<TodoInput & { important: boolean; done: boolean }>) => this.http.patch<Created>(`/todos/${id}`, body);
  deleteTodo = (id: string) => this.http.delete<Deleted>(`/todos/${id}`);
  getRandomQuote = () => this.http.get<Quote>("/quotes/random");

  getIcons = (group?: string) => this.http.get<IconItem[]>(`/icons${query({ group })}`);
  createIcon = (body: IconInput) => this.http.post<Created>("/icons", body);
  updateIcon = (id: string, body: Partial<IconInput>) => this.http.patch<Created>(`/icons/${id}`, body);
  deleteIcon = (id: string) => this.http.delete<Deleted>(`/icons/${id}`);
  uploadIcon = (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return this.http.post<{ iconUrl: string }>("/icons/upload", form);
  };
}
