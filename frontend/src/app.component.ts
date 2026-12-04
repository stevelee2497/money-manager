import { ChangeDetectionStrategy, Component, inject, signal } from "@angular/core";
import { takeUntilDestroyed } from "@angular/core/rxjs-interop";
import { Router, RouterOutlet } from "@angular/router";
import { AuthService } from "@auth0/auth0-angular";
import { Toasts } from "./components/toasts.component";
import { TopBar } from "./components/top-bar.component";
import { LandingComponent } from "./pages/landing/landing.component";

/** Anonymous visitors see the landing page at `/` (login happens on the Auth0 hosted page); any other URL sends them there. */
@Component({
  selector: "app-root",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [RouterOutlet, TopBar, Toasts, LandingComponent],
  template: `
    @if (authenticated() === null) {
      <div class="loading-screen"><div class="loading-spinner"></div></div>
    } @else if (authenticated()) {
      <div class="flex h-screen bg-gray-50 dark:bg-gray-900">
        <div class="flex-1 flex flex-col min-w-0 overflow-hidden">
          <app-top-bar />
          <main class="flex-1 overflow-y-auto p-2 md:p-6"><router-outlet /></main>
        </div>
        <app-toasts />
      </div>
    } @else {
      <app-landing />
    }
  `,
})
export class AppComponent {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  protected readonly authenticated = signal<boolean | null>(null);

  constructor() {
    // isAuthenticated$ only emits once Auth0 has finished loading (including the redirect callback).
    this.auth.isAuthenticated$.pipe(takeUntilDestroyed()).subscribe((authenticated) => {
      this.authenticated.set(authenticated);
      if (!authenticated && window.location.pathname !== "/") this.router.navigateByUrl("/", { replaceUrl: true });
    });
  }
}
