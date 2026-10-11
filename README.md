# Insightforge

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 21.2.24.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Vitest](https://vitest.dev/) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

Playwright is intentionally not installed yet. Its future dependencies, configuration, and tests belong entirely inside `playwright/`, as specified in `docs/insightforge/architecture.md`.

## Library configuration

The application configures Tailwind through `.postcssrc.json`, a prebuilt Material theme in `src/styles.css`, root NgRx Store/Effects, development-only Store DevTools, and lazy Highcharts with accessibility and local chart exporting. CDK is an explicit dependency. Feature states/effects are registered by their owning routes.

The application opens at `/login`. Sign in using the seeded demo account:

- Email: `vipin.ks@insightforge.demo`
- Password: `InsightForge@2026`

Successful login opens a protected Home placeholder with sign-out. The full project dashboard will be built separately. Login uses Reactive Forms, Angular Material, and NgRx user state through the shared HTTP service and local mock backend.

Session data is encrypted with Web Crypto AES-GCM under `masterData`; mock backend data is stored separately under `mockBackend`. This browser-only demo uses a reproducible client-side key, so encryption does not provide production authentication or protect data from someone with access to the application. Use localhost or HTTPS for Web Crypto. V1 mock sessions have no time-based expiry. Login persists across refresh and browser reopening. There are no frontend expiry timers, warnings, or background refresh requests. A protected API 401 clears authentication and redirects to Login; 403 preserves the session and shows the permission error. Explicit logout revokes the mock session.

HTML opening tags are kept on a single line. HTML files are excluded from Prettier to preserve this convention.

Run the unit tests once with:

```bash
npm test -- --watch=false
```

On Windows, open the repository using its actual directory casing (`insightforge` here). Launching tests from a differently cased path can cause duplicate module resolution and Angular injection-context errors in Vitest.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
