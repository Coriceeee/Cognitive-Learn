import { defineTheme } from "@astryxdesign/core/theme";

/**
 * Cognitive Learn AI's Astryx theme.
 *
 * Astryx supplies accessible, reusable interaction primitives; CLA owns the
 * visual identity, six module colors, language, and information hierarchy.
 * The fixed light mode matches the existing contrast-tested CLA experience.
 */
export const cognitiveLearnTheme = defineTheme({
  name: "cognitive-learn",
  typography: {
    scale: { base: 14, ratio: 1.2 },
    body: {
      family: "Inter",
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
    },
    heading: {
      family: "Inter",
      fallbacks: 'ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      weights: { 3: "bold", 4: "bold" },
    },
  },
  motion: { tempo: 1, character: "crisp" },
  tokens: {
    "--color-background-surface": ["#ffffff", "#17283a"],
    "--color-background-body": ["#f4f7fb", "#101d2a"],
    "--color-background-card": ["#ffffff", "#17283a"],
    "--color-background-popover": ["#ffffff", "#1d3042"],
    "--color-background-muted": ["#edf4fa", "#1d3042"],
    "--color-accent": ["#286fba", "#7db9ef"],
    "--color-accent-muted": ["#eaf3fc", "#233d55"],
    "--color-text-primary": ["#173b59", "#e6f1fa"],
    "--color-text-secondary": ["#58728b", "#a9bfd2"],
    "--color-text-disabled": ["#8fa2b4", "#71869a"],
    "--color-text-accent": ["#1d5797", "#91c7f5"],
    "--color-on-accent": ["#ffffff", "#102235"],
    "--color-info": ["#347eae", "#78bde9"],
    "--color-info-muted": ["#edf6fc", "#1d3549"],
    "--color-on-info": ["#ffffff", "#102235"],
    "--color-success": ["#23856b", "#65c6a0"],
    "--color-success-muted": ["#e8f6ef", "#1e3c36"],
    "--color-on-success": ["#ffffff", "#102235"],
    "--color-warning": ["#a66b1c", "#e7b969"],
    "--color-warning-muted": ["#fff5e4", "#463822"],
    "--color-on-warning": ["#ffffff", "#102235"],
    "--color-error": ["#b34b55", "#f28a91"],
    "--color-error-muted": ["#fff0f0", "#462b31"],
    "--color-on-error": ["#ffffff", "#102235"],
    "--color-border": ["#dce7f1", "#2b4055"],
    "--radius-container": "16px",
  },
});
