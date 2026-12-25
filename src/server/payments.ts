/**
 * طرق الدفع. الدفع عند الاستلام هو الوحيد المفعل.
 * لإضافة بوابة إلكترونية: اعمل كائن جديد بنفس الشكل، خلي start() تعمل جلسة دفع عند البوابة وترجع رابطها،
 * وضيف route للـ webhook يحدث orders.paymentStatus بعد التحقق من التوقيع. isEnabled() تقرأ المفاتيح من env.
 */
export type PaymentMethod = {
  id: string; label: string; description: string; isEnabled: () => boolean;
  start: (order: { id: string; number: string; total: number }) => Promise<{ redirectUrl?: string }>;
};
export const PAYMENT_METHODS: PaymentMethod[] = [
  { id: "cod", label: "الدفع عند الاستلام", description: "ادفع كاش للمندوب لما الطلب يوصلك", isEnabled: () => true, start: async () => ({}) },
];
export const enabledPayments = () => PAYMENT_METHODS.filter((m) => m.isEnabled());
export const paymentLabel = (id: string) => PAYMENT_METHODS.find((m) => m.id === id)?.label ?? id;
