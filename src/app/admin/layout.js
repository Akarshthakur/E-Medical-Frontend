import Shell from "@/components/Shell";
export default function Layout({ children }) {
  return <Shell role="ADMIN" menu={[["/admin", "Dashboard"], ["/admin/doctors", "Doctors and departments"], ["/admin/staff", "Staff accounts"], ["/admin/beds", "Ward beds"], ["/admin/blood", "Blood stock"]]}>{children}</Shell>;
}
