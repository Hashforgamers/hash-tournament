import type { Config } from "tailwindcss";
import colors from "tailwindcss/colors";
import animate from "tailwindcss-animate";

const token = (name: string) => `hsl(var(--${name}) / <alpha-value>)`;

const config: Config = {
  content: ["./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./lib/**/*.ts"],
  theme: {
    // The only colours in the app. Other Tailwind families are left out on purpose.
    colors: {
      inherit: colors.inherit, current: colors.current, transparent: colors.transparent, black: colors.black, white: colors.white,
      emerald: colors.emerald, red: colors.red, amber: colors.amber,
      background: token("background"), foreground: token("foreground"), card: token("card"), popover: token("card"),
      muted: { DEFAULT: token("muted"), foreground: token("muted-foreground") }, accent: { DEFAULT: token("muted"), foreground: token("foreground") },
      primary: token("primary"),
      go: token("go"), border: token("border"), ring: token("ring"),
    },
    fontSize: {
      xs: ["13px", "18px"], sm: ["15px", "21px"], base: ["16px", "23px"], lg: ["18px", "25px"], xl: ["21px", "27px"], "2xl": ["26px", "31px"],
      "3xl": ["33px", "37px"], "4xl": ["42px", "45px"], "5xl": ["54px", "55px"],
    },
    fontFamily: { sans: [`"Inter Variable"`, "system-ui", "sans-serif"] },
    extend: { borderRadius: { sm: "6px", md: "8px", lg: "14px", xl: "24px" } },
  },
  plugins: [animate],
};

export default config;
