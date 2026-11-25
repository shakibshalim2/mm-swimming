import { policyMetadata, PolicyPageView } from "@/components/shop/policy-page";

// Text and on/off: Admin → Pages
export const generateMetadata = () => policyMetadata("privacy-policy");

export default function PrivacyPolicyPage() {
  return <PolicyPageView slug="privacy-policy" />;
}
