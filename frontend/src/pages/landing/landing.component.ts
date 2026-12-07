import { ChangeDetectionStrategy, Component, inject } from "@angular/core";
import { AuthService } from "@auth0/auth0-angular";
import { Glyph } from "../../components/glyph.component";
import { ThemeService } from "../../lib/theme.service";
import { formatAmount } from "../../lib/format";

const FEATURES = [
  { title: "Wallets", text: "Keep cash, bank accounts and cards in separate wallets and see your total balance at a glance.", icon: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" },
  { title: "Transactions", text: "Record income and expenses with dates and notes, then filter and review them per wallet.", icon: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" },
  { title: "Categories and icons", text: "Organise spending with your own categories, each with an emoji or an uploaded icon.", icon: "M7 7h.01M7 3h5c.53 0 1.039.211 1.414.586l6 6a2 2 0 010 2.828l-4.172 4.172a2 2 0 01-2.828 0l-6-6A2 2 0 016 9V4a1 1 0 011-1z" },
  { title: "Transfers", text: "Move money between your wallets in one step; both sides are recorded together.", icon: "M8 7h12m0 0l-4-4m4 4l-4 4m0 6H4m0 0l4 4m-4-4l4-4" },
  { title: "Dark mode", text: "Switch between a light and a dark theme; your choice is remembered.", icon: "M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" },
  { title: "Made for mobile", text: "The layout is designed for phones first and scales up to the desktop.", icon: "M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" },
];

const SHOWCASE = [
  { title: "Your balance at a glance", text: "A total balance, a split by wallet, and this month's income and expense in one column.", src: "landing/wallets-overview.png", alt: "Wallet overview with total balance, pie chart and wallet tiles" },
  { title: "Every transaction in one list", text: "Filter by type, category and date range, then add a transaction or a transfer in one tap.", src: "landing/wallets-transactions.png", alt: "Transaction list with filters" },
  { title: "Add a wallet", text: "Name it, set an opening balance and currency, and pick an icon.", src: "landing/wallet-modal.png", alt: "Add Wallet dialog" },
  { title: "Record a transaction", text: "Amount, date, category, note and wallet: a few fields and you are done.", src: "landing/transaction-modal.png", alt: "Add Transaction dialog", recent: [
      { note: "Dinner with friends", category: "Food & Drink", amount: 45 },
      { note: "Monthly salary", category: "Salary", amount: 3200 },
      { note: "Metro card top-up", category: "Transport", amount: 20 },
  ] },
  { title: "Your own categories", text: "Built-in income and expense categories, plus any you create yourself.", src: "landing/categories.png", alt: "Income and expense categories", wide: true },
  { title: "A library of icons", text: "Choose from ready-made icons or add your own emoji or image.", src: "landing/icons.png", alt: "Icon library", wide: true },
];

const ICONS = {
  sun: "M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z",
  moon: "M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z",
};

@Component({
  selector: "app-landing",
  imports: [Glyph],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: "contents" },
  templateUrl: "./landing.component.html",
})
export class LandingComponent {
  private readonly auth = inject(AuthService);
  protected readonly theme = inject(ThemeService);
  protected readonly features = FEATURES;
  protected readonly showcase = SHOWCASE;
  protected readonly icons = ICONS;
  protected readonly formatAmount = formatAmount;

  protected signIn() {
    this.auth.loginWithRedirect({ appState: { target: "/" } });
  }
}
