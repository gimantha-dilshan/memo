/* Clerk look for sign-in and sign-up. Colours match the landing page. */
const ink = "#17171b";
const accent = "#0f7669";
const accentDark = "#09594f";
const muted = "#595961";
const line = "#d9d7e0";

const control = {
  minHeight: "48px",
  borderRadius: "14px",
  fontSize: "16px",
};

export const authAppearance = {
  options: {
    logoPlacement: "none" as const,
    socialButtonsVariant: "blockButton" as const,
    socialButtonsPlacement: "top" as const,
  },
  variables: {
    colorPrimary: accent,
    colorForeground: ink,
    colorMutedForeground: muted,
    colorBackground: "#fdfdfb",
    colorInput: "#ffffff",
    colorInputForeground: ink,
    colorDanger: "#c4262e",
    fontFamily: "var(--font-figtree), sans-serif",
    borderRadius: "14px",
  },
  elements: {
    rootBox: { width: "100%", maxWidth: "400px" },
    cardBox: { width: "100%", maxWidth: "100%", border: 0, borderRadius: 0, boxShadow: "none", overflow: "visible" },
    card: { padding: 0, gap: "28px", background: "transparent", border: 0, borderRadius: 0, boxShadow: "none" },
    header: { textAlign: "left", alignItems: "flex-start", gap: "8px" },
    headerTitle: { fontSize: "38px", lineHeight: 1.05, fontWeight: 620, letterSpacing: "-0.05em" },
    headerSubtitle: { fontSize: "17px", lineHeight: 1.45, color: muted, marginTop: "6px" },
    socialButtonsBlockButton: {
      ...control,
      background: "#ffffff",
      border: `1px solid ${line}`,
      boxShadow: "none",
      "&:hover": { background: "#edf8f5", borderColor: accent },
    },
    socialButtonsBlockButtonText: { fontSize: "16px", fontWeight: 600, color: ink },
    dividerText: { fontSize: "14px", color: muted },
    dividerLine: { background: line },
    formFieldLabel: { fontSize: "15px", fontWeight: 600, color: ink },
    formFieldInput: {
      ...control,
      paddingInline: "16px",
      border: `1px solid ${line}`,
      boxShadow: "none",
      "&:hover": { borderColor: "#aaa5ba", boxShadow: "none" },
      "&:focus": { borderColor: accent, boxShadow: `0 0 0 3px ${accent}2e` },
    },
    formButtonPrimary: {
      ...control,
      borderRadius: "50px",
      background: ink,
      border: 0,
      // Clerk draws a purple rim with box-shadow; it outranks a plain rule
      "&, &:hover, &:focus, &:active": { boxShadow: "none !important" },
      fontWeight: 600,
      "&::after": { display: "none" },
      "&:hover": { background: accentDark },
      "&:focus-visible": { outline: `2px solid ${accent}`, outlineOffset: "3px" },
    },
    buttonArrowIcon: { display: "none" },
    footer: { marginTop: "24px", background: "none", "& > *": { border: 0 } },
    footerAction: { justifyContent: "flex-start", margin: 0, padding: 0 },
    footerActionText: { fontSize: "16px", color: muted },
    footerActionLink: {
      fontSize: "16px",
      fontWeight: 600,
      whiteSpace: "nowrap",
      color: accent,
      "&:hover": { color: accentDark },
    },
  },
};
