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

The application opens at `/login`. Owner authentication uses Supabase Auth. Add the Supabase project URL and publishable key to `src/environments/environment.ts`; these are frontend configuration values, not the Formbricks Management API key. Create owner accounts in Supabase Auth. The Formbricks key belongs only in Supabase Edge Function secrets.

HTML opening tags are kept on a single line. HTML files are excluded from Prettier to preserve this convention.

Run the unit tests once with:

```bash
npm test -- --watch=false
```

On Windows, open the repository using its actual directory casing (`insightforge` here). Launching tests from a differently cased path can cause duplicate module resolution and Angular injection-context errors in Vitest.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.
