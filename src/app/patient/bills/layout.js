import { notFound } from "next/navigation";
import { PAYMENT_ENABLED } from "@/lib/config";

// While payment is off, this page does not exist
export default function BillsLayout({ children }) {
  if (!PAYMENT_ENABLED) notFound();
  return children;
}
