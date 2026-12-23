import "@fontsource/mukta/400.css";
import "@fontsource/mukta/500.css";
import "@fontsource/mukta/600.css";
import "@fontsource/mukta/700.css";
import "@fontsource/mukta/800.css";
import "./globals.css";
import { HOSPITAL_NAME } from "@/lib/config";
import { LangProvider } from "@/lib/lang";

export const metadata = {
  title: `${HOSPITAL_NAME}: Smart Healthcare`,
  description: "Book OPD visits, follow the queue, and see prescriptions and lab reports.",
};
export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body><LangProvider>{children}</LangProvider></body>
    </html>
  );
}
