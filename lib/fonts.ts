import { JetBrains_Mono } from "next/font/google";

// Self-hosted by next/font. Monaco and xterm measure glyphs by family name, so they get the real (hashed) name, not a CSS var.
export const codeFont = JetBrains_Mono({ subsets: ["latin"], variable: "--font-code", display: "swap" });
export const codeFontFamily = `${codeFont.style.fontFamily}, Consolas, "Courier New", monospace`;
