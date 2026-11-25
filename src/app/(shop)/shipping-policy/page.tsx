import { policyMetadata, PolicyPageView } from "@/components/shop/policy-page";

// Text and on/off: Admin → Pages
export const generateMetadata = () => policyMetadata("shipping-policy");

export default function ShippingPolicyPage() {
  return <PolicyPageView slug="shipping-policy" />;
}
