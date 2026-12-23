import Shell from "@/components/Shell";
const MENU = [["/doctor", "Today's queue"], ["/doctor/slots", "My time slots"]];
export default function Layout({ children }) {
  return <Shell role="DOCTOR" menu={MENU}>{children}</Shell>;
}
