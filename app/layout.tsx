import "./globals.css";
export const metadata = { title: process.env.EVENT_TITLE || "Event Registration" };
export default function Root({ children }: { children: React.ReactNode }) { return <html lang="en"><body>{children}</body></html>; }
