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

## Overview

**Creative North Star: "The Systems Field Manual"**

The interface should feel like a carefully edited engineering document: direct, legible, and built around evidence. Martian Grotesk establishes an architectural frame while the two Atkinson families make long reading and technical metadata unusually comfortable.

Personality comes from exact spacing, ruled structure, and a rare copper signal—not from generic cybersecurity decoration. The system explicitly rejects AI slop, fake terminals, cyberpunk neon, gratuitous gradients, glow, glass, interchangeable card grids, and effects without meaning.

**Key Characteristics:**

- High-contrast typography with clear role separation.
- Flat, ruled surfaces instead of decorative elevation.
- One restrained accent with a functional purpose.
- Dense technical content with generous reading rhythm.
- Light and dark themes that share structure, not simple inversion.

## Colors

Warm graphite and bone-white establish the dark default; the light theme moves to a cool neutral field. Copper-amber is the only brand signal and must remain rare.

### Primary

- **Copper Marker:** reserved for active navigation, focus, links, selected filters, rules, and the center of the X mark.

### Neutral

- **Warm Graphite:** the dark reading field.
- **Raised Graphite:** tonal separation for interactive and code surfaces.
- **Bone Signal:** primary type and the architectural mark.
- **Quiet Stone:** secondary copy and metadata.
- **Structural Rule:** hairline separation only.
- **Cool Field:** the light reading surface.
- **Carbon Ink:** light-theme primary type.

**The Copper Signal Rule.** Accent marks hierarchy or state; it never fills space merely to decorate it.

## Typography

**Display Font:** Martian Grotesk
**Body Font:** Atkinson Hyperlegible Next
**Label/Mono Font:** Atkinson Hyperlegible Mono

**Character:** Martian is broad and structural, Atkinson Next is open and humane, and Atkinson Mono makes technical metadata compact without becoming terminal cosplay.

### Hierarchy

- **Display:** identity and page titles; use strong scale contrast and short line lengths.
- **Headline:** section and article headings; balanced wrapping is mandatory.
- **Body:** long-form reading at a maximum measure of 62 characters.
- **Label:** tags, code language, and compact metadata only; uppercase is limited to short values.

**The Three-Voice Rule.** Martian frames, Atkinson Next explains, and Atkinson Mono annotates. Never exchange their roles for novelty.

## Elevation

The system is flat by default. Depth comes from surface lightness, whitespace, hairline rules, and interaction state. Shadows are forbidden as ambient decoration and reserved for the mobile navigation overlay where separation from content is functional.

**The Ruled Surface Rule.** If spacing and a one-pixel rule can express hierarchy, adding a floating container is prohibited.

## Components

### Buttons

- **Shape:** precise corners with only a slight softening.
- **Primary:** copper fill, dark text, and a compact confident weight.
- **Secondary:** transparent fill with a structural border.
- **Hover / Focus:** state is communicated through color and a visible focus ring, never glow.

### Chips

- **Style:** mono metadata inside a compact full border.
- **State:** copper text, border, and a minimal accent wash indicate selection.

### Cards / Containers

- **Corner Style:** nearly square.
- **Background:** flat at rest; a raised tonal surface appears only on interaction.
- **Shadow Strategy:** none.
- **Border:** bottom rules organize lists; full borders contain standalone technical panels.

### Navigation

Navigation uses Atkinson Next with 44-pixel interaction targets. Default links are quiet, active links use the accent, and mobile navigation becomes a bordered overlay without changing the information architecture.

### Social Image

Every Open Graph image uses real page front matter, the three established font roles, a left-aligned content hierarchy, and the architectural X. Titles must never be rasterized from an AI mock or truncated while vertical space remains.

## Do's and Don'ts

### Do:

- **Do** let real technical content and exact metadata carry credibility.
- **Do** preserve Martian Grotesk, Atkinson Hyperlegible Next, and Atkinson Hyperlegible Mono in their assigned roles.
- **Do** use solid color, hairline rules, and generous negative space.
- **Do** keep every generated social image deterministic and tied to Jekyll front matter.

### Don't:

- **Don't** introduce AI slop: generic developer-portfolio tropes, gratuitous gradients or glow, fake terminal decoration, interchangeable card grids, visual noise, or effects that communicate nothing.
- **Don't** add cyberpunk neon, circuit-board patterns, shields, locks, glassmorphism, or generic security iconography.
- **Don't** replace the established fonts with approximations inside generated assets.
- **Don't** create a second manual path for social images or keep obsolete fallback artwork.
