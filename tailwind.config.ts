import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        "near-black": "#090909",
        "almost-white": "#f7f9fa",
        "soft-white": "#f0f0f0",
        steel: "#828384",
        graphite: "#474747",
        iron: "#423738",
        ash: "#6b6b6b",
        "signal-violet": "#af50ff",
        "lavender-mist": "#e1bdff",

        /* Backward compatibility mappings */
        ink: "#f7f9fa",
        paper: "#090909",
        carbon: "#ffffff",
        void: "#090909",
        panel: "#090909",
        "grid-magenta": "#af50ff",
        "signal-cyan": "#e1bdff",
        "dusk-violet": "#af50ff",
        "amber-alert": "#af50ff",
        "chrome-text": "#f7f9fa",
        "chrome-muted": "#828384",
      },
      fontFamily: {
        whyte: ["var(--font-whyte-inktrap)", "ui-sans-serif", "sans-serif"],
        "whyte-mono": ["var(--font-whyte-inktrap-mono)", "ui-monospace", "monospace"],
        grandslang: ["var(--font-grandslang)", "serif"],

        /* Backward compatibility font mappings */
        nh: ["var(--font-whyte-inktrap)", "ui-sans-serif", "sans-serif"],
        condensed: ["var(--font-whyte-inktrap-mono)", "ui-monospace", "monospace"],
        display: ["var(--font-grandslang)", "serif"],
        body: ["var(--font-whyte-inktrap)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-whyte-inktrap-mono)", "ui-monospace", "monospace"],
      },
      borderRadius: {
        DEFAULT: "8px",
        sm: "6px",
        md: "8px",
        lg: "10.8px",
        xl: "12px",
        "2xl": "19.2px",
        card: "19.2px",
        pill: "1584px",
        full: "9999px",
      },
      boxShadow: {
        subtle: "rgba(16, 24, 40, 0.05) 0px 1px 2px 0px",
        beacon: "0 0 25px rgba(175, 80, 255, 0.4)",
        "beacon-sm": "0 0 12px rgba(175, 80, 255, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
