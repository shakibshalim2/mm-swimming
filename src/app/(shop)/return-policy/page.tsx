import { policyMetadata, PolicyPageView } from "@/components/shop/policy-page";

// Text and on/off: Admin → Pages
export const generateMetadata = () => policyMetadata("return-policy");

export default function ReturnPolicyPage() {
  return <PolicyPageView slug="return-policy" />;
}
