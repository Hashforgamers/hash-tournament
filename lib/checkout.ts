import { track } from "@/lib/analytics";
import { hostApi } from "@/lib/api";

const SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
type Order = { order_id: string; amount: number; currency: string; description: string; key: string; name: string };
type Paid = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
declare global { interface Window { Razorpay?: new (options: Record<string, unknown>) => { open: () => void } } }

let loading: Promise<void> | null = null;
function load() {
  if (window.Razorpay) return Promise.resolve();
  loading ||= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = SCRIPT;
    script.onload = () => resolve();
    script.onerror = () => { loading = null; script.remove(); reject(new Error("The payment window could not open. Check your connection or ad blocker, then try again.")); };
    document.head.append(script);
  });
  return loading;
}

/** Pays a fee to Hash. Resolves to false when the person closed the window without paying. */
export async function payHash(orderPath: string, email: string): Promise<boolean> {
  const [order] = await Promise.all([hostApi<Order>(orderPath, "POST"), load()]);
  const fee = orderPath.startsWith("/verification") ? "verification_fee" : "platform_fee";
  const sale = { currency: order.currency, value: order.amount / 100, items: [{ item_id: fee, item_name: fee, item_category: "host_fee", price: order.amount / 100, quantity: 1 }] };
  track("begin_checkout", sale);
  const paid = await new Promise<Paid | null>((resolve) => {
    new window.Razorpay!({
      key: order.key, order_id: order.order_id, amount: order.amount, currency: order.currency, name: order.name, description: order.description,
      prefill: { email }, theme: { color: "#5620cb" }, handler: resolve, modal: { ondismiss: () => resolve(null) },
    }).open();
  });
  if (!paid) return false;
  await hostApi("/payments/confirm", "POST", { order_id: paid.razorpay_order_id, payment_id: paid.razorpay_payment_id, signature: paid.razorpay_signature });
  track("purchase", { ...sale, transaction_id: paid.razorpay_payment_id });
  return true;
}
