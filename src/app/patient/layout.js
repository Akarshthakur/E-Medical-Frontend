import Shell from "@/components/Shell";

const MENU = [
  ["/patient", "Home"], ["/patient/symptoms", "Find a department"], ["/patient/book", "Book a visit"], ["/patient/visits", "My visits"],
  ["/patient/records", "Reports and records"], ["/patient/vitals", "Vitals"], ["/patient/bills", "Bills"], ["/patient/profile", "Profile and allergies"],
];
export default function Layout({ children }) {
  return <Shell role="PATIENT" menu={MENU}>{children}</Shell>;
}
