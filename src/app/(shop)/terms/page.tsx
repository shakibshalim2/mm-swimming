import { policyMetadata, PolicyPageView } from "@/components/shop/policy-page";

// Text and on/off: Admin → Pages
export const generateMetadata = () => policyMetadata("terms");

export default function TermsPage() {
  return <PolicyPageView slug="terms" />;
}
