# Relay Changelog — Release Notes Dashboard

A Level 2 frontend web application built with **HTML5**, **CSS3**, and **Vanilla JavaScript** demonstrating aesthetic CSS micro-effects, strict client-side input validation, shimmer skeleton loaders, custom animated toast notifications, keyboard accessibility, and `@media (prefers-reduced-motion: reduce)` support.

---

## Project Structure

```text
├── index.html          # Semantic HTML5 shell, ARIA landmarks, composer form, toast region
├── src/
│   ├── styles.css      # CSS3 design tokens, layout, micro-effects, skeletons, reduced-motion rules
│   ├── main.js         # Application state, filtering, DOM rendering, form & card interactions
│   ├── validation.js   # Client-side validation rules (length, regex, SemVer, duplicates)
│   ├── toast.js        # Animated toast notification stack with auto-dismiss & Undo actions
│   └── data.js         # Default release entries & localStorage persistence
└── README.md
```

---

## Aesthetic CSS3 Micro-Effects

All motion effects animate **compositor-only properties** (`transform` and `opacity`) to avoid layout thrashing and settle within 150–280ms using an ease-out settling curve (`cubic-bezier(0.16, 1, 0.3, 1)`):

1. **Card Hover Lift & Crisp Border Contrast (`.release-card`)**: Hovering subtly translates cards upward (`translateY(-2px)`) while deepening border contrast and elevation shadow.
2. **Card Enter / Exit Transitions**: Newly published or restored cards animate smoothly into the feed (`@keyframes card-enter`), and archived cards glide out (`@keyframes card-exit`) before DOM removal.
3. **Tactile Button Micro-Interactions (`.btn`, `.card-action-btn`)**: Primary buttons lift slightly on hover (`translateY(-1px)`), compress gently on press (`scale(0.975)`), and trigger a spring count bump (`@keyframes count-bump`) when acknowledging a release.
4. **Button Loading State (`.btn.is-loading`)**: Submitting valid form input disables pointer interaction, sets `aria-busy="true"`, reveals a CSS border spinner (`@keyframes spin`), and transitions the label to `"Publishing..."`.
5. **Geometry-Matched Shimmer Skeleton Loaders (`.skeleton-card`, `.shimmer`)**: Clicking **Refresh Feed** swaps in skeleton cards matching the release card geometry, using a `transform: translateX(-100% -> 100%)` gradient sweep (`@keyframes shimmer-sweep`).
6. **Animated Toast Notification Panel (`.toast-region`, `.toast`)**:
   - Slides and fades in (`@keyframes toast-enter`) and out (`@keyframes toast-exit`).
   - Displays a `transform: scaleX(...)` auto-dismiss progress bar that pauses on hover or keyboard focus (`focus-within`).
   - Supports manual dismiss buttons, `Escape` key dismissal, and interactive **Undo** actions on archived items.
7. **Subtle Input Feedback**: Invalid fields display a crisp crimson border, status icon, and a gentle horizontal shake (`@keyframes input-shake`); valid touched inputs display a subtle emerald border and checkmark.

---

## Input Validation Rules (`src/validation.js`)

Before publishing a release note, every field is validated client-side on blur, on subsequent input, and on submit:

| Field | Required | Length Bounds | Allowed Characters / Format |
| :--- | :--- | :--- | :--- |
| **Release Title** | Yes | `6–80` chars | Letters, numbers, spaces, and `.,:&()/-` (`^[a-zA-Z0-9\s.,:&()/-]+$`) |
| **Version** | Yes | Max `20` chars | Strict SemVer (`^v(0\|[1-9]\d*)\.(0\|[1-9]\d*)\.(0\|[1-9]\d*)$`, e.g. `v2.15.0`) + duplicate check against existing releases |
| **Channel** | Yes | — | One of `Production`, `Staging`, `Beta` |
| **Change Category** | Yes | — | One of `Feature`, `Improvement`, `Fix`, `Breaking` |
| **Release Owner** | Yes | `2–40` chars | Letters, spaces, periods, apostrophes, and hyphens (`^[a-zA-Z\s.'-]+$`) |
| **Release Summary** | Yes | `20–320` chars | Excludes angle brackets (`< >`) and ASCII control characters |

### Accessibility & ARIA Behavior
- Every input associates its hint and error element via `aria-describedby` and sets `aria-invalid="true"` when invalid.
- Inline error messages use `role="alert"`.
- On failed form submission, a form-level summary banner (`#form-alert` with `role="alert"` and `aria-live="assertive"`) announces the error count and moves keyboard focus directly to the first invalid field.
- Keyboard focus rings (`:focus-visible`) and a skip link (`.skip-link`) are enabled across all interactive controls.
- **`prefers-reduced-motion: reduce`**: Automatically disables transforms, shakes, shimmers, and sliding animations. You can also toggle **Reduced Motion** directly in the sidebar footer to preview the behavior interactively.

---

## Running Locally

### Prerequisites
- [Node.js](https://nodejs.org/) (v18 or later) and `npm`

### Steps

1. **Install dependencies** (used for Vite local dev server & production bundling):
   ```bash
   npm install
   ```

2. **Start the local development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

3. **Build for production** (optional):
   ```bash
   npm run build
   npm run preview
   ```

---

## Pushing to GitHub

1. **Initialize Git** (if not already initialized) and stage all files:
   ```bash
   git init
   git add .
   git commit -m "Build Relay Changelog release notes dashboard with CSS3 micro-effects"
   ```

2. **Create a new repository on GitHub** (for example, `relay-changelog`) without adding an extra README or license so there are no merge conflicts.

3. **Link your remote and push**:
   ```bash
   git branch -M main
   git remote add origin https://github.com/<your-username>/relay-changelog.git
   git push -u origin main
   ```
