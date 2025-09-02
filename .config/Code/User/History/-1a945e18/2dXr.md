# AI Resume Optimizer – Detailed Frontend Design (Dark Mode, Tokyo Night Theme)

---

## Design Philosophy

- **Modern, Sleek, and Spacious**: Immersive layouts with generous padding/margins, minimalist ornamental clutter, and powerful visual hierarchy.
- **Dark Mode-First**: All screens, UI components, and modals are designed for dark mode by default.
- **Tokyo Night Colors**: Deep blue backgrounds, subtle gradients, neon accent colors, and muted foregrounds; inspired by the [Tokyo Night VSCode theme](https://github.com/enkia/tokyo-night-vscode-theme).
- **Smooth Micro-Animations**: Animations for navigation, section entry/exit, button feedback, field focus, and progress, all driven by Framer Motion or similar.
- **Elegant Shadows and Blur Effects**: Card-style surfaces layered with elevation and soft blurs for modals, as in modern macOS/Linear.app interfaces.

---

## Branding \& Color Palette

- **Background**: Deep blue `#1a1b26` (primary surface), `#16161e` (sheets/panels), linear gradients for hero sections.
- **Primary Accent**: Neon blue `#7aa2f7`, Electric purple `#bb9af7`.
- **Secondary Accent**: Light cyan `#7dcfff`, Bright teal `#2ac3de`, Soft magenta `#f7768e`.
- **Foreground**: Whisper white `#c0caf5` for main text, graphite gray `#565f89` for muted UI elements.
- **Success/Error**: Mint `#9ece6a`, Neon red `#f7768e`.
- **Borders**: Very subtle (`#24283b`), with layered softness or gradients where appropriate.
- **Font**: Inter (fallbacks: Poppins, system-ui); `font-sans`.

---

## Responsive Spacing

- `24-48px` side gutters for content; 12-column grid for desktop, 6 for mobile.
- `32-40px` minimum vertical padding on major blocks; comfortable touch targets.

---

## Animations \& Interactivity

- Progressive fade/slide transitions between all main screens.
- Floating cards and modals softly blur and zoom-in from behind (20%-40% opacity mask).
- Buttons: Slightly brighten and scale (1.06x) on hover, ripple/glow for active state.
- Textfields: Animated underline and shadow, hint text with gentle fade in.

---

## Main UI Components \& Pages

### 1. Landing Page / Home (`/`)

- **Hero**:
  Full-screen, layered gradient background (left→right: \#24283BBF → \#1a1b26). - Minimalist logotype, top-left; action nav (“How it works”, “Pricing”, “Get Started”) top-right. - Large headline:
  > "**Create an Impressive, ATS-Optimized Resume**"
  > in glowing neon blue `#7aa2f7` with animated highlights.
      - Subheadline:
  > "Your next job is a resume away – crafted by AI, perfected by you."
      - Main CTA:
          - Big rounded button (animated pulse) “Build My Resume Now”
          - Secondary “See Templates”, flat
      - Right of hero: Glassmorphic, angled card with a sample resume; “live build” animation on hover.
      - Lower: 3-feature grid; each feature card floats slightly and will spring up on hover (e.g., "Lightning Fast", "Perfect for ATS", "8+ Stunning Templates")
- **Testimonial Carousel**:
  Neon-lit cards with avatar, brief quote, animated stars.
- **Footer**:
  Thin line `#24283b`, navigation links, social glyphs, copyright.

---

### 2. Authentication (Login / Register)

- Centered modal card, dark blur over background.
- Inputs have “floating label” interaction, animated border glow on focus.
- Google/LinkedIn buttons with icon, neon line hover.
- Animated feedback for errors and successful login (slide-in banners, not alerts).

---

### 3. Dashboard / User Home

- Left sidebar (semi-transparent glass blur, with neon border highlight on the selected nav).
- Large greeting (“Welcome back, Sara!”), cards for “Your Resumes”, “Recent Activity”, “Avg ATS Score”.
- Card-style resume lists:
  Each card shows ATS badge (green/yellow/red ring), last modified date, quick edit and download actions (icons light up on hover).
- Floating “+ New Resume” glowing button at bottom right, with subtle idle bouncing effect.
- Hamburger menu replaces sidebar on mobile.

---

### 4. Resume Builder Wizard (`/resume/builder`)

- 5-step horizontal stepper at top with progress dots (progress color: \#7aa2f7, rest: \#565f89).
- **Step panels:**
  - **Import**: Tile selector for paste, file upload, or job URL; file dropzone with animated border.
  - **Job Analysis**: Two-pane: left shows job requirements list as tags, right has “job fit” radar chart.
  - **AI Content**: Side-by-side editable textarea + live-formatted preview card; “Regenerate” spins, tone switcher chip group (select effect glows).
  - **Select Template**: Carousel of 8 real-time template mockups. Selected template scales up with blue glow, muted others fade.
  - **Review \& Export**: Keyboard-navigable preview in a shadowed card; sticky top bar with “Download PDF/Word” and ATS Score badge.
- “Back/Next” buttons: Large neon-outlined, left-right arrows; transition the content panel via a left/right slide.
- **Loading states:** Dim overlay w/ animated glowing spinner, slight color blur.

---

### 5. ATS Score Panel

- Fixed right or bottom dock, expands on click.
- Circular progress donut (`#7aa2f7` → `#9ece6a`) animates when score changes.
- Accordion of reason cards, each with checklist items and neon check/cross.
- “Fix Now” button animates, scrolls wizard to the relevant section.

---

### 6. LinkedIn Import Modal

- Full-viewport modal, glass blur, tight colored accent border.
- OAuth loader: Blue shimmer bar, avatar appears when ready.
- Show mapping preview as drag-sortable list (animated drop shadow).
- On success: Sparkling confetti overlay (neon particles that fade quickly).

---

### 7. Settings / Profile

- Two-column glass card; side nav for tabs (“Profile”, “Billing”, “Notifications”).
- Billing tab: Plan card with neon border, usage bar, and animated “Upgrade” button.
- Notification toggle switches spring animated.

---

## UI Libraries \& Techniques

- **Next.js App Router** (`/app`), layout with React context for theme and state.
- **TailwindCSS** with custom dark theme, extend with Tokyo Night colors and gradients.
- **Framer Motion** for all animated entrances, hover effects, and micro-interactions.
- **Radix UI or shadcn/ui** for accessible components (modals, tooltips, menu, etc).
- **Heroicons/Phosphor** for consistent, modern iconography.

---

## Example Color Tokens (for Tailwind extension)

```js
// tailwind.config.js theme.extend.colors
tokyo: {
  'bg': '#1a1b26',
  'surface': '#16161e',
  'primary': '#7aa2f7',
  'accent': '#bb9af7',
  'cyan': '#7dcfff',
  'teal': '#2ac3de',
  'magenta': '#f7768e',
  'white': '#c0caf5',
  'gray': '#565f89',
  'border': '#24283b',
  'success': '#9ece6a',
  'warning': '#e0af68',
},
```

## Accessibility \& Responsiveness

- Sufficient contrast for all elements on dark backgrounds.
- Focus indicators: glowing ring, follows brand accent.
- Keyboard nav: All popups, modals, stepper, tooltips reachable.
- Full mobile responsiveness; sidebar converts to bottom bar, stepper becomes swipeable.

---

## Animations

- Page transitions: `/dashboard`, `/resume/builder` component fade+slide in/out.
- Button hover: box-grow and shadow, light glow edge on accent color.
- Card hover: elevate, stronger shadow, border shift to accent color.
- Modal open: fade in + blur background; close: scale down, fade out.

---
