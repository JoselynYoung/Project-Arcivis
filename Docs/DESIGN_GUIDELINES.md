# Arcivis Design and UI System Guidelines

This document defines Arcivis's UI/UX design system: visual direction, tokens, layout, component patterns, motion, accessibility, and copy rules. It is written for developers and AI coding assistants. For folder structure see `Docs/ARCHITECTURE.md`; for stage and roadmap status see `Docs/ROADMAP.md`.

Rules marked **MUST** are hard requirements. Anything else is a default you may break with a stated reason. When a rule and a real product need collide, write the reason down in the pull request or task report.

---

## 1. Design Direction

Arcivis is a study companion for Indonesian students: calm, legible, and friendly, not a tech demo. The UI should feel like a well-made study tool, not a landing page.

### Dials

Arcivis runs at:

| Dial       | Value        | Meaning                                                                                         |
| :--------- | :----------- | :---------------------------------------------------------------------------------------------- |
| **ENERGY** | 2 (Balanced) | Clear brand presence in headers and empty states, quiet everywhere data is dense.               |
| **RHYTHM** | 2 (Balanced) | Consistent page shells with deliberate breaks: hero band on Home, plain canvas on data screens. |
| **MOTION** | 2 (Balanced) | State feedback and entry transitions, no scroll choreography, no parallax.                      |

Every page must hold these values. A dashboard does not get hero animation; a marketing section does not look like a settings table.

### Identity

Three elements carry the Arcivis identity. Use them on purpose, not as wallpaper:

1. **Primary blue gradient** (`from-primary-800 to-primary-700`) on the active navigation item and primary actions.
2. **Dot grid** on the app canvas (Section 5).
3. **Soft, layered surfaces**: white cards over a tinted canvas, thin borders, small shadows.

### One focal point

Every screen has exactly one element that is clearly the most important: the page heading plus its primary action. Everything else defers through size, weight, and color. If two elements compete, demote one.

### Reason per decision

Before finishing a UI task, be able to state one line per major choice: why this color, why this radius, why this layout, why this icon. If the answer is "it looks modern", the choice is not finished.

---

## 2. Color Palette

Defined in `src/routes/layout.css` through Tailwind CSS v4 `@theme`.

### Primary Blue

| Token         | Hex       | Usage                                                     |
| :------------ | :-------- | :-------------------------------------------------------- |
| `primary-50`  | `#eff6ff` | Active/hover item background, pill badge                  |
| `primary-100` | `#dbeafe` | Subtle border (`border-primary-100/60`)                   |
| `primary-200` | `#bfdbfe` | Radial dot pattern background                             |
| `primary-600` | `#1e7dd4` | Brand accent, primary icon, active link                   |
| `primary-700` | `#1565b3` | Hover text state, gradient target                         |
| `primary-800` | `#0f4d8a` | Active-state gradient (`from-primary-800 to-primary-700`) |
| `primary-900` | `#0c3d6e` | High-contrast text                                        |
| `primary-950` | `#0a2540` | Deepest brand text                                        |

**Note**: `primary-300` does not exist; do not assume it does.

### Secondary and Neutrals

- **Accent Cyan**: `--color-accent: #0891b2` (highlight and badge).
- **Muted Surface**: `--color-surface-muted: #f4f9fc` (secondary background).
- **Slate Text**: headings `text-slate-800`/`text-slate-900`, body `text-slate-600`/`text-slate-500`, muted `text-slate-400`.

### Color rules

- **MUST** use tokens (`primary-*`, `slate-*`, `accent`, `surface-muted`). No raw hex in components, no pure red/blue/green.
- One accent moment per screen. Accent cyan is a highlight, not a second brand color. Do not use it for primary buttons.
- Semantic colors (success, warning, danger) follow the matching Tailwind family (`emerald`, `amber`, `rose`) and appear only in feedback, never as decoration.
- **MUST** meet WCAG AA contrast: 4.5:1 for body text, 3:1 for large text (18px+ or 14px bold). `text-slate-400` is for metadata only, never for content the user must read. Check contrast against the lightest point of any gradient the text crosses.
- Dark mode is not shipped. Do not add `dark:` variants or a theme toggle until the roadmap says so.

---

## 3. Typography

- **Page Heading (H1)**: `text-3xl font-bold text-slate-800 leading-snug`
- **Section Title (H2)**: `text-xl font-semibold text-slate-800`
- **Card Title (H3)**: `text-base font-medium text-slate-700`
- **Body/Description**: `text-sm text-slate-500`
- **Caption/Badge**: `text-xs font-medium`

Rules:

- One `h1` per page. Do not skip levels (`h1` to `h3`).
- **MUST** avoid uppercase labels with wide tracking (`HOW IT WORKS`). Use sentence case in Indonesian copy.
- Numbers that change or align in columns (scores, timers, statistics) need `tabular-nums`.
- Long text in flex rows needs `min-w-0` plus `truncate` or `line-clamp-2`, otherwise the label pushes the layout.
- Headings: `text-wrap: balance`. Paragraphs: `text-wrap: pretty`.
- Use `…` not `...` in loading and truncated labels: `Memuat…`, `Menyimpan…`.
- Don't mix typefaces. The stack is the default UI sans from the app shell; do not introduce a display font for one section.

---

## 4. Layout and Spacing

- Page padding: `p-4 sm:p-6 md:p-8`, content column `max-w-*` where the screen reads better narrow.
- Spacing comes from the Tailwind scale only (`gap-2`, `gap-4`, `gap-6`, `space-y-6`). No arbitrary pixel values unless a measured design requires it.
- Vary rhythm between sections: a dense list is not followed by another dense list without a heading, divider, or whitespace break.
- Grids over manual widths; flex with `min-w-0` over guessing.
- Full-bleed or fixed elements respect safe areas: `env(safe-area-inset-bottom)` for the mobile bar.
- **MUST** work from 320px up. No horizontal overflow, no clipped cards, no text escaping containers. `overflow-x: clip` on `html, body` stays as a safety net, not as a fix for a broken layout.

---

## 5. Surfaces and Background

### Canvas

The dot grid is the Arcivis canvas. It belongs to the app shell, not to every panel.

```html
<main
	class="relative min-w-0 flex-1 bg-white bg-[radial-gradient(var(--color-primary-200)_1px,transparent_1px)] bg-size-[24px_24px]"
>
	<div class="absolute inset-0 bg-linear-to-r from-primary-50/60 to-transparent"></div>
	<div class="relative z-10 p-4 sm:p-6 md:p-8">
		<!-- Page Content -->
	</div>
</main>
```

- **Allowed**: app shell background, empty states, Home hero band.
- **Not allowed**: behind dense tables, forms, code blocks, or inside cards. The pattern must never sit directly under small text.
- Gradient overlay stays single-direction and low opacity. No mesh gradients, no colored orbs, no glow backgrounds.

### Glass

Glassmorphism is an accent, not the character of the app.

- **Dose cap**: `backdrop-blur-*` on at most 2 element types per screen.
- **Approved uses**: floating mobile bottom bar, sticky header over scrolling content, a single hero panel.
- **Not allowed**: blurred navbar + cards + modal + sidebar at the same time. Cards on the canvas are solid white.
- Glass always pairs with a real layer purpose (element floats over content). Blur for texture alone is not enough.

### Elevation

| Level | Use                             | Class                     |
| :---- | :------------------------------ | :------------------------ |
| 0     | canvas, static panels           | none                      |
| 1     | cards, inputs                   | `shadow-xs` / `shadow-sm` |
| 2     | hovered card, dropdown, popover | `shadow-md`               |
| 3     | mobile bar, modal, drawer       | `shadow-lg` / `shadow-xl` |

Shadow marks elevation. Do not put a shadow on every element, and do not stack a shadow on a card inside a shadowed container.

### Radius scale

Radius encodes hierarchy. Do not make everything pill-shaped.

| Element                              | Radius         |
| :----------------------------------- | :------------- |
| Inputs, buttons, nav items           | `rounded-lg`   |
| Cards, panels                        | `rounded-2xl`  |
| Modals, sheets, large containers     | `rounded-3xl`  |
| Badges, avatars, icon buttons, pills | `rounded-full` |

Never `rounded-full` on a card, modal, or input.

---

## 6. Components

### A. Navigation Sidebar (Desktop)

- Expanded: `w-64 px-4`; collapsed: `w-20 px-3`.
- Active link: `bg-linear-to-br from-primary-800 to-primary-700 text-white shadow-xs`.
- Inactive link: `text-slate-500 hover:bg-primary-50 hover:text-primary-700`.
- Collapse toggle keeps a `aria-label` and a visible focus ring.
- Every nav item points at a route that exists. No placeholder destinations.

### B. Floating Bottom Bar (Mobile)

```html
<nav
	class="fixed right-4 bottom-6 left-4 rounded-full border border-primary-100/60 bg-white/90 shadow-lg backdrop-blur-md"
></nav>
```

- Maximum 5 destinations.
- Active item: `text-primary-700` plus weight or a filled icon, never color alone.
- Add `padding-bottom: env(safe-area-inset-bottom)` on the container that reserves space for the bar.
- Tap targets at least 44x44px.

### C. Cards

```html
<article
	class="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm transition-[box-shadow,transform] duration-200 hover:shadow-md"
></article>
```

- One border, one shadow level. No card inside a bordered card inside a shadowed panel.
- Hover changes shadow or border, not both plus a color shift plus a lift.
- Titles are `h3`. Meta text is `text-xs text-slate-400`.
- Avoid identical card grids where every card has the same size, icon, and padding regardless of content.

### D. Buttons

| Variant   | Class                                                                                                               |
| :-------- | :------------------------------------------------------------------------------------------------------------------ |
| Primary   | `bg-primary-600 hover:bg-primary-700 active:bg-primary-800 text-white font-medium px-4 py-2.5 rounded-lg shadow-sm` |
| Secondary | `border border-slate-300 bg-white text-slate-700 rounded-lg shadow-xs hover:bg-slate-50`                            |
| Ghost     | `text-slate-600 hover:bg-slate-100 rounded-lg`                                                                      |
| Danger    | `bg-rose-600 hover:bg-rose-700 text-white rounded-lg`                                                               |

- Heights: `h-9` (small), `h-10` (default), `h-11` (primary mobile action). Minimum 44px tap target on touch layouts.
- One primary button per view. Secondary actions are secondary: no gradient, no strong shadow.
- Labels are specific and Indonesian: `Simpan Catatan`, `Mulai Latihan`, `Hapus Diskusi`. Never `Lanjutkan` or `Klik di sini` without context.
- Icon-only buttons need `aria-label` and a tooltip when the icon is not universal.
- Loading state: keep the button enabled until the request starts, then show a spinner and keep the label width stable (or use `Memproses…`). Never disable submit silently without feedback.

### E. Badges and Tags

`bg-primary-50 text-primary-700 text-xs px-3 py-1 rounded-full font-medium`

- Badges carry real status (`Selesai`, `Draf`, `3 baru`), not decoration.
- No capsule plus glow plus dot plus uppercase stacked together.
- No "AI Powered", "Beta", or "Baru" badge unless it states a real product state.

### F. Forms

- Every field has a visible `<label>` bound with `for`/`id`. Placeholder is not a label.
- Use the correct `type` and `inputmode`: `email`, `tel`, `url`, `numeric`.
- Validate after interaction, not on load: use `:user-invalid` or an explicit touched state. Never show errors while the user is still typing the first characters.
- Errors are inline next to the field, in Indonesian, and say how to fix it: `Email belum valid. Contoh: nama@sekolah.sch.id`.
- Focus the first invalid field on submit.
- Disable spellcheck on codes, usernames, and emails.

### G. Overlays

- Use native `<dialog>` for modals and the Popover API for menus and tooltips where possible; both bring focus handling and Escape for free.
- Escape closes. Click outside closes for non-destructive panels only.
- `overscroll-behavior: contain` on scrollable overlays.
- Destructive actions need confirmation or an undo window, never an instant irreversible delete.

---

## 7. Iconography

- Library: `@lucide/svelte`.
- Sizes: navigation/menu `size={20}`/`22`, header/brand `size={24}`, small inline icons `size={16}`.
- Colors follow state: `text-primary-600` (brand/active), `text-slate-400` (default).

Rules:

- Icons must carry meaning. Do not put an icon on every button, heading, and badge by default. Text-only buttons are fine and often stronger.
- No decorative sparkle, star, magic, lightning, diamond, or robot icons.
- Decorative icons get `aria-hidden="true"`; icon-only controls get `aria-label`.
- Do not mix Lucide with another icon set.

---

## 8. Interaction States

Every interactive element defines all of these, or it is unfinished:

| State    | Requirement                                                                                                                   |
| :------- | :---------------------------------------------------------------------------------------------------------------------------- |
| Default  | token colors, `cursor-pointer` on enabled controls, `cursor-not-allowed` on disabled                                          |
| Hover    | visible change, wrapped in `@media (hover: hover) and (pointer: fine)` when it affects layout or contrast                     |
| Active   | pressed feedback, `active:scale-[0.98]` or a darker shade. Never rely on hover alone on touch                                 |
| Focus    | `focus-visible:ring-2 focus-visible:ring-primary-600 focus-visible:ring-offset-2`. Never `outline-none` without a replacement |
| Disabled | reduced contrast plus `cursor-not-allowed`, and a reason available to the user                                                |
| Loading  | spinner or skeleton, stable layout, `aria-busy` where relevant                                                                |

Data surfaces have three states, always designed:

- **Empty**: what this is, plus the action that fills it. In Indonesian, second person.
- **Loading**: skeleton or spinner that matches the final layout, no layout jump.
- **Error**: what failed, what to do next, and a retry control.

A screen that only works with data present is not ready.

---

## 9. Motion Spec

Motion communicates state change. It never performs for its own sake.

### Durations

| Interaction                | Duration     |
| :------------------------- | :----------- |
| Press, hover, toggle color | 100 to 160ms |
| Tooltip, small popover     | 125 to 200ms |
| Dropdown, menu, accordion  | 150 to 250ms |
| Modal, drawer, sheet       | 200 to 400ms |
| Page or route transition   | 200 to 300ms |

### Easing

- Entering and moving elements: `ease-out` or `cubic-bezier(0.23, 1, 0.32, 1)`.
- Leaving elements: `ease-in`.
- Never `linear` for UI state changes.

### Rules

- **MUST** list transition properties explicitly. `transition-all` is banned; use `transition-[box-shadow,transform]`, `transition-colors`, `transition-opacity`.
- Animate only `transform`, `opacity`, `filter`, and `box-shadow`. Animating `width`, `height`, `top`, `left`, or `margin` is banned for layout that runs during interaction. One exception: a persistent shell panel (the sidebar collapse) may transition `width`, because `transform` cannot reflow its siblings.
- Do not animate keyboard-driven actions. High-frequency actions (typing, Tab, scrolling) get no entrance animation.
- Enter from a small offset and opacity, never from `scale(0)` or total invisibility of layout chrome. Popovers and menus originate from their trigger; modals stay centered.
- Stagger only when a list arrives as a group, at 30 to 80ms per item, and only for the first render.
- Every animation is interruptible. A user action mid-transition wins.
- Anything that loops or runs longer than 5 seconds needs a pause or hide control.

### Modern CSS for reveals

Prefer CSS entry transitions over JavaScript:

```css
.panel {
	opacity: 1;
	translate: 0;
	transition:
		opacity 200ms ease-out,
		translate 200ms ease-out;
}

@starting-style {
	.panel {
		opacity: 0;
		translate: 0 -8px;
	}
}
```

- `@starting-style` handles entry. Exit is defined by the hidden state.
- For height changes (accordion, expandable panel), `interpolate-size: allow-keywords` on `:root` plus a `block-size` transition replaces `max-height` hacks. Supported in Chromium only; other browsers jump instantly, which is an acceptable fallback.
- `transition-behavior: allow-discrete` on the display transition when hiding with `display`; declare it separately, not inside the `transition` shorthand.
- Include `overlay` in the transition list when animating `<dialog>` or popover so the exit keeps the top layer.

### Reduced motion

```css
@media (prefers-reduced-motion: reduce) {
	*,
	*::before,
	*::after {
		animation-duration: 0.01ms !important;
		animation-iteration-count: 1 !important;
		transition-duration: 0.01ms !important;
		scroll-behavior: auto !important;
	}
}
```

Keep opacity or color feedback under reduced motion; remove movement, parallax, and stagger.

---

## 10. Accessibility

Non-negotiable baseline:

- **Semantics first**: `<button>` for actions, `<a href>` for navigation, `<label>` for fields, landmarks (`header`, `nav`, `main`, `footer`). No clickable `div` or `span`.
- **Keyboard**: everything reachable with Tab in visual order, activatable with Enter or Space, Escape closes overlays. Focus is never trapped or lost after closing a dialog.
- **Focus visible**: a ring on every focused control, in both light surfaces and tinted panels.
- **Names**: icon-only buttons have `aria-label`; images have `alt` (empty when decorative); fields have labels.
- **Announcements**: async feedback (toast, validation, save) is in an `aria-live` region.
- **Zoom**: never `user-scalable=no` or `maximum-scale=1`.
- **Targets**: 44x44px minimum on touch.
- **Color is never the only signal**: pair it with text, weight, or an icon.
- Sticky bars must not cover a focused element: `scroll-margin-top` on anchors and focusable targets.

---

## 11. Copy and Content

UI copy is Indonesian. Documentation is English. Do not translate identifiers, subject names, or route labels.

- **Language**: second person, active voice, direct. `Simpan perubahan`, not `Perubahan akan disimpan`.
- **Specific labels**: the button names the action and the object (`Simpan Catatan`, `Hapus Jadwal`), not `OK` or `Lanjutkan`.
- **No buzzwords**: no `seamless`, `revolusioner`, `AI powered`, `next-gen`, `canggih`, `mudah` without evidence.
- **No em dash** (`—`) in UI copy. Use comma, period, colon, or parentheses.
- **No fabricated data**: no invented statistics, testimonials, avatars, or names. Use honest placeholders marked as such (`[DATA ASLI]`, `Segera hadir`).
- **Punctuation**: `…` for pending states, typographic quotes if quotes are needed, `&nbsp;` between a number and its unit.
- **Numbers and dates**: format with `Intl.NumberFormat` and `Intl.DateTimeFormat` with the `id-ID` locale. No hand-rolled date strings.
- **Errors** say what happened and the next step, never just "Terjadi kesalahan".
- Empty states explain the value and the action: `Belum ada catatan. Mulai dari materi yang sedang kamu pelajari.`

---

## 12. Anti-patterns and Delivery Gate

### Anti-patterns

Reject these on sight:

- Blue-to-purple gradients, glow everywhere, colored orbs, mesh backgrounds.
- Glass on four surfaces at once.
- Every element pill-shaped, or every element `rounded-3xl`.
- `transition-all`, animating layout properties, entrance animation on everything.
- Icon on every label, generic sparkle icons, arrows on every CTA.
- Uniform card grids with identical padding, icon, and height regardless of content.
- Placebo controls: search that does not filter, export that only toasts, buttons with no handler.
- Dead nav links, sections that exist only to fill a template.
- Fake statistics, fake testimonials, invented user names or photos.
- Grey text on grey background, focus rings removed, `outline-none` alone.
- Placeholder used as a label.

### Delivery gate

Run before calling any UI task done. Every item needs evidence, not memory.

**Hard gate**

- [ ] No horizontal overflow, clipped text, or broken layout from 320px up.
- [ ] All text meets 4.5:1 contrast (3:1 for large text).
- [ ] Every interactive element does something real; no placeholders masquerading as features.
- [ ] Empty, loading, and error states exist on every data surface.
- [ ] Keyboard: Tab order works, Enter/Space activate, Escape closes, focus ring visible.
- [ ] No em dash, no fabricated statistic, testimonial, name, or claim.
- [ ] `npm run check`, `npm run lint`, `npm run build` pass.
- [ ] The app was actually run and every control clicked, with the result recorded.

**Design gate**

- [ ] Dials held: ENERGY 2 / RHYTHM 2 / MOTION 2 on this screen.
- [ ] One focal point, stated in one line.
- [ ] Radius, shadow, and glass usage match Sections 5 and 6.
- [ ] Transitions list explicit properties; reduced motion respected.
- [ ] Copy is Indonesian, specific, and action-named.
- [ ] No anti-pattern from the list above is present.

A task with any unchecked item is unfinished, not approved.

---

## 13. AI Collaboration Guidelines for New UI

1. **Do not use generic flat colors** (pure red/pure blue); use `primary-*` or `slate-*` tokens.
2. Use `rounded-2xl`/`rounded-3xl` for primary containers/cards and `rounded-lg`/`rounded-full` only for controls and badges.
3. List transition properties explicitly. `transition-all` is banned.
4. Support every breakpoint (`sm:`/`md:`/`lg:`), not only desktop.
5. Do not pass Tailwind classes to the `style` attribute (for example, `style="background-color: {tailwindClassString}"`); that is not valid CSS and has caused a real invisible-badge bug. Put the value in `class="... {tailwindClassString}"`.
6. Before writing modern CSS or browser APIs (dialogs, popovers, anchor positioning, container queries, view transitions), query the bundled `modern-web-guidance` skill instead of relying on memory, and follow its fallback guidance.
7. Every candidate design decision must survive one question: would this look the same if the name changed? If yes, it needs identity, not decoration.
