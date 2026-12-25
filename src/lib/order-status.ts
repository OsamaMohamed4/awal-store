import type { OrderStatus } from "@/db/schema";

export const STATUS_LABEL: Record<OrderStatus, string> = {
  pending: "في انتظار التأكيد", confirmed: "اتأكد", processing: "بيتجهز", shipped: "خرج للشحن", delivered: "اتسلم", cancelled: "ملغي",
};
export const STATUS_HINT: Record<OrderStatus, string> = {
  pending: "استلمنا طلبك وهنراجعه.", confirmed: "الطلب اتراجع واتأكد.", processing: "بنجهز المنتجات ونغلفها.",
  shipped: "الطلب في الطريق ليك.", delivered: "الطلب وصل.", cancelled: "الطلب اتلغى والكميات رجعت للمخزون.",
};
/** الانتقالات المسموحة بين حالات الطلب */
export const NEXT_STATUS: Record<OrderStatus, OrderStatus[]> = {
  pending: ["confirmed", "cancelled"], confirmed: ["processing", "cancelled"], processing: ["shipped", "cancelled"],
  shipped: ["delivered", "cancelled"], delivered: [], cancelled: [],
};
export const FLOW: OrderStatus[] = ["pending", "confirmed", "processing", "shipped", "delivered"];
