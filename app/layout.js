import "./globals.css";

export const metadata = {
  title: "Unheard India | Stories that must not be forgotten",
  description:
    "An independent public-interest platform documenting significant cases, court developments, and voices seeking to be heard.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
