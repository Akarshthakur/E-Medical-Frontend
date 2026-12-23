import Shell from "@/components/Shell";
export default function Layout({ children }) {
  return <Shell role="PHARMACIST" menu={[["/pharmacy", "Prescriptions"], ["/pharmacy/stock", "Medicine stock"]]}>{children}</Shell>;
}
