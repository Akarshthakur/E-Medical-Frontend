import Shell from "@/components/Shell";
export default function Layout({ children }) {
  return <Shell role="LAB" menu={[["/lab", "Test orders"]]}>{children}</Shell>;
}
