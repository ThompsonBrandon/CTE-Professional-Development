import "../styles/globals.css";

export const metadata = {
  title: "CTE Network MVP",
  description: "Career & Technical Education teacher network"
};

export default function RootLayout({
  children
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
