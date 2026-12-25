---
name: Xoel Rodríguez
description: A precise, evidence-led identity for systems, security, and applied ML work and technical writing.
colors:
  dark-background: "oklch(0.22 0.006 48)"
  dark-surface: "oklch(0.28 0.007 48)"
  dark-text: "oklch(0.94 0.006 70)"
  dark-secondary: "oklch(0.78 0.01 62)"
  dark-border: "oklch(0.42 0.008 55)"
  dark-accent: "oklch(0.78 0.09 55)"
  light-background: "oklch(0.96 0.003 260)"
  light-text: "oklch(0.16 0.008 270)"
  light-accent: "oklch(0.52 0.12 38)"
typography:
  display:
    fontFamily: "Martian Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.6rem, 5.5vw, 4.5rem)"
    fontWeight: 500
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  body:
    fontFamily: "Atkinson Hyperlegible Next, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 350
    lineHeight: 1.65
  label:
    fontFamily: "Atkinson Hyperlegible Mono, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1.6
    letterSpacing: "0.06em"
rounded:
  xs: "2px"
  sm: "3px"
  md: "4px"
spacing:
  xs: "0.25rem"
  sm: "0.5rem"
  md: "1rem"
  lg: "1.5rem"
  xl: "2.5rem"
  2xl: "4rem"
  3xl: "6rem"
  4xl: "8rem"
components:
  button-primary:
    backgroundColor: "{colors.dark-accent}"
    textColor: "{colors.dark-background}"
    rounded: "{rounded.sm}"
    padding: "0.65rem 1rem"
  button-secondary:
    backgroundColor: "transparent"
    textColor: "{colors.dark-text}"
    rounded: "{rounded.sm}"
    padding: "0.65rem 1rem"
  chip:
    backgroundColor: "transparent"
    textColor: "{colors.dark-secondary}"
    typography: "{typography.label}"
    rounded: "{rounded.xs}"
    padding: "0.2rem 0.45rem"
---

# Design System: Xoel Rodríguez

<!-- impeccable:design-map -->
Name: Xoel Rodríguez
Colors: primary: dark-accent oklch(0.78 0.09 55); neutral: dark-background oklch(0.22 0.006 48); primary: light-accent oklch(0.52 0.12 38); neutral: dark-surface oklch(0.28 0.007 48) (+5 more in the sidecar)
Fonts: Martian Grotesk (display); Atkinson Hyperlegible Next (body); Atkinson Hyperlegible Mono (label)
Type sizes: display clamp(2.6rem, 5.5vw, 4.5rem), body 1rem, label 0.75rem
Spacing: xs 0.25rem, sm 0.5rem, md 1rem, lg 1.5rem, xl 2.5rem, 2xl 4rem, 3xl 6rem, 4xl 8rem
Radius: xs 2px, sm 3px, md 4px
North Star: "The Systems Field Manual"
Rules:
- The Copper Signal Rule. Accent marks hierarchy or state; it never fills space merely to decorate it.
- The Three-Voice Rule. Martian frames, Atkinson Next explains, and Atkinson Mono annotates.
- The Ruled Surface Rule. If spacing and a one-pixel rule can express hierarchy, adding a floating container is prohibited.
Don't:
- Don't introduce AI slop: generic developer-portfolio tropes, gratuitous gradients or glow, fake terminal decoration, interchangeable card grids, visual noise, or effects that communicate nothing.
- Don't add cyberpunk neon, circuit-board patterns, shields, locks, glassmorphism, or generic security iconography.
- Don't replace the established fonts with approximations inside generated assets.
- Don't create a second manual path for social images or keep obsolete fallback artwork.
Do:
- Do let real technical content and exact metadata carry credibility.
- Do preserve Martian Grotesk, Atkinson Hyperlegible Next, and Atkinson Hyperlegible Mono in their assigned roles.
- Do use solid color, hairline rules, and generous negative space.
- Do keep every generated social image deterministic and tied to Jekyll front matter.
Components (9): Buttons, Chips, Navigation, Social Image, Primary Button, Secondary Button, Filter Chip, Navigation Link, Ruled Work Item
Full: .impeccable/design-full.md (read a section when you need its detail)
