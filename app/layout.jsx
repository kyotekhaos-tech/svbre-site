import './globals.css';
export const metadata = { title: "SVBRE — Official Store", description: "Limited drops. Heavy aesthetic." };
export default function RootLayout({ children }) {
  return (<html lang="en"><body className="bg-neutral-950">{children}</body></html>);
}
