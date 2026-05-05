# Design System Strategy: The Kinetic Pulse

## 1. Overview & Creative North Star: "The Kinetic Pulse"
This design system rejects the static, grid-locked nature of traditional event discovery apps. Our North Star is **The Kinetic Pulse**—a visual language that mimics the ebb and flow of a live crowd. We move away from "template" layouts by embracing **Intentional Asymmetry** and **Tonal Depth**. 

To capture the high energy of social discovery, we utilize overlapping elements (z-axis depth) and a high-contrast typography scale. Surfaces should feel like they are floating and interacting, never "pasted" onto a flat background. We prioritize breathing room over borders, using white space as a structural element to direct the user’s eye toward the "Action" (The Vibrant Orange).

## 2. Color Theory & Tonal Architecture
The palette is anchored in a high-energy orange, but its premium feel is derived from how it interacts with the sophisticated "Surface" hierarchy.

### The "No-Line" Rule
**Explicit Instruction:** Designers are prohibited from using 1px solid borders for sectioning or containment. Boundaries must be defined solely through background color shifts or subtle tonal transitions. For example, a `surface-container-low` section sitting on a `surface` background creates a sophisticated boundary that feels integrated, not boxed in.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers. We use the `surface-container` tiers to create "nested" depth:
- **Base Layer:** `surface` (#fff5ed)
- **Secondary Sectioning:** `surface-container-low` (#ffeedf)
- **Primary Content Cards:** `surface-container` (#ffe4c9)
- **High-Interaction Floating Elements:** `surface-container-highest` (#ffd6ab)

### The Glass & Gradient Rule
To move beyond a "standard" flat look, use **Glassmorphism** for floating map overlays and navigation bars. Use semi-transparent versions of `surface` with a `backdrop-blur` of 20px–30px.
- **Signature Texture:** Primary CTAs should not be flat. Apply a subtle linear gradient from `primary` (#8c4a00) to `primary-container` (#fd8b00) at a 135-degree angle to provide a "glow" that feels alive.

## 3. Typography: The Editorial Voice
We pair the technical precision of **Inter** with the character-rich **Plus Jakarta Sans** to create a high-end editorial feel.

*   **Display (Plus Jakarta Sans):** Used for "Hero" event titles. The large scale (`display-lg` at 3.5rem) creates a sense of importance and "loudness" essential for a social app.
*   **Headlines (Plus Jakarta Sans):** Used for category headers. Bold and expressive.
*   **Body & Labels (Inter):** Used for all functional data. Inter’s high x-height ensures legibility even when layered over complex map backgrounds or vibrant imagery.
*   **Hierarchy Note:** Use `on-surface-variant` (#7a5426) for secondary metadata (dates, locations) to ensure it recedes behind the `primary` event titles.

## 4. Elevation & Depth
We convey hierarchy through **Tonal Layering** rather than traditional drop shadows.

*   **The Layering Principle:** Place a `surface-container-lowest` card on a `surface-container-low` section. This creates a soft, natural lift that mimics fine paper stocks.
*   **Ambient Shadows:** For floating Map Markers or Action Buttons, use extra-diffused shadows: `blur: 24px`, `spread: -4px`, `opacity: 6%`. The shadow color must be a tint of `on-surface` (#452800), never pure black.
*   **The "Ghost Border" Fallback:** If a container sits on a photograph, use a "Ghost Border": `outline-variant` (#d4a46f) at 15% opacity. 100% opaque borders are strictly forbidden.

## 5. Components & Primitives

### Interactive Buttons
*   **Primary:** Gradient fill (`primary` to `primary-container`). Corner radius: `full` (9999px) for high energy.
*   **Secondary:** No fill. `Ghost Border` (15% opacity `outline-variant`). Text in `primary`.
*   **Haptic Feedback:** All buttons should feel "springy." On press, scale down to 0.96.

### Kinetic Map Markers
*   **Dynamic Scaling:** Markers must scale based on "Hype Level." A standard event uses a small circle; a trending "Hot" event uses a `surface-container-highest` pill with a `primary` pulse animation.
*   **Styling:** Use `full` roundedness and `surface-bright` backgrounds to pop against the map.

### Event Cards
*   **Forbidden:** Divider lines.
*   **Structure:** Use `spacing-6` (1.5rem) of vertical white space to separate content chunks. Use `surface-container` for the card body and `surface-container-highest` for an inner "ticket" or "date" badge to create internal depth.
*   **Rounding:** Apply `md` (1.5rem) to the main container.

### Pulsing Input Fields
*   **States:** Default state uses `surface-container-low`. On focus, the background shifts to `surface-container-lowest` and a subtle 2px "glow" (using `primary` at 20% opacity) expands outward. No hard borders.

## 6. Do’s and Don’ts

### Do
*   **Do** overlap elements. Let an event image "break" the container of a card to create 3D energy.
*   **Do** use the Spacing Scale strictly. Asymmetric padding (e.g., `8` on the left, `12` on the right) can be used for "Editorial" headlines to break the grid.
*   **Do** use `primary` (#8c4a00) for text-based calls to action to maintain high contrast and accessibility.

### Don't
*   **Don't** use 100% black (#000000). Use `on-primary-fixed` (#180800) for deep shadows or text to maintain the warmth of the orange palette.
*   **Don't** use standard "Material Design" shadows. Our shadows must feel like ambient light hitting a surface, not a digital effect.
*   **Don't** use dividers. If you feel you need a line, you actually need more white space (refer to `spacing-8` or `10`).