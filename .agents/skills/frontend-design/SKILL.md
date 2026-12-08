---
name: frontend-design
description: >-
  High-craft visual and interface design principles. Use when designing,
  refactoring, or styling UI components, landing pages, dashboards, booking
  flows, cards, typography, and color systems to ensure non-generic, premium aesthetics.
---

# Frontend Design

Approach design with intentionality, high visual craft, and a distinctive point of view. Avoid generic, cookie-cutter "AI generated" UI templates.

## 1. Grounding in the Subject Matter
- For a **modern barbershop / grooming brand**:
  - Aesthetics should feel sophisticated, clean, masculine, and welcoming (e.g. rich dark slates, deep charcoal, brushed gold/amber accents, clean off-white contrasts).
  - Visual hierarchy must prioritize customer trust, barber craftsmanship, clear service pricing, and seamless booking.
  - Avoid sterile corporate SaaS looks and generic purple gradients.

## 2. Typography with Character
- Typography carries the soul and personality of the application.
- Pair typefaces with purpose (e.g., strong, display sans or refined serif for headings, high-legibility neutral sans for body and inputs).
- Define a strict typographic scale. Avoid noisy variations in font sizes.
- **Tells of AI-generated UI to AVOID:**
  - Putting single random words in italics or accent colors inside headings.
  - Indiscriminate all-caps on small labels without letter-spacing.
  - Redundant uppercase badge/pill tags above every single title.
- Maintain comfortable line lengths (< 75 characters) and proper line-height (`leading-relaxed` for reading, `leading-tight` for large headlines).

## 3. Layout, Spacing & Visual Structure
- Structural elements (borders, dividers, cards, subtle backgrounds) should organize information, not just decorate.
- Use intentional spacing scales (consistent `4px` / `8px` grid: `gap-4`, `gap-6`, `p-6`).
- Establish high contrast between active states, interactive buttons, and passive background elements.
- Ensure cards and sections have clear visual grouping so the user's eye naturally glides to the Call-to-Action (CTA).

## 4. Intentional Micro-Interactions & Motion
- Micro-animations should be functional and answer user actions (hover states, tap feedback, modal reveals, accordion expands).
- Avoid gratuitous bounce effects or entrance animations on every single card as you scroll; they feel sluggish and scream "generated template".
- Use smooth transitions (`transition-colors duration-200`, `transition-transform duration-150`).

## 5. Crafting Production UI
- Provide rich empty states, loading skeletons matching the actual content shape, and contextual error alerts.
- Form inputs must feel tactile and well-padded (`py-3 px-4`), with visible focus-visible rings for accessibility.
- Buttons should have distinct hierarchies: Primary (solid high-contrast), Secondary (soft tonal or border), Tertiary (ghost/text).
