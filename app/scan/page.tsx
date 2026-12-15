import { ScannerWorkspace } from "@/components/verification/scanner-workspace";

export const metadata = { title: "Scan student ID" };
export const dynamic = "force-dynamic";

export default function ScanPage() {
  return <ScannerWorkspace />;
}
