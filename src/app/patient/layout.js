import Shell from "@/components/Shell";
import { PAYMENT_ENABLED } from "@/lib/config";

const MENU = [
  ["/patient", "Home"], ["/patient/symptoms", "Find a department"], ["/patient/book", "Book a visit"], ["/patient/visits", "My visits"],
  ["/patient/records", "Reports and records"], ["/patient/vitals", "Vitals"], ...(PAYMENT_ENABLED ? [["/patient/bills", "Bills"]] : []), ["/patient/profile", "Profile and allergies"],
];
export default function Layout({ children }) {
  return <Shell role="PATIENT" menu={MENU}>{children}</Shell>;
}
