/**
 * Tipos y constantes compartidos entre @phaway/api y @phaway/web.
 * Solo tipos y utilidades puras: nada de dependencias de Node ni del navegador.
 */

export const WHATSAPP_SALES_NUMBER = '51965769340';

export const ORDER_STATUSES = ['pending', 'confirmed', 'delivered', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderItemInput {
  variantId: string;
  quantity: number;
}

export interface OrderInput {
  customerName: string;
  customerPhone: string;
  notes?: string;
  items: OrderItemInput[];
  paidAmount?: string;
  confirm?: boolean;
  couponCode?: string;
}

export interface OrderItemDto {
  id: string;
  quantity: number;
  unitPrice: string;
  snapshotName: string;
  variant: {
    id: string;
    size: string;
    color: string;
    sku: string;
    product: { id: string; name: string; slug: string; mainImageUrl: string };
  };
}

export interface OrderDto {
  id: string;
  orderNumber: string;
  customerName: string;
  customerPhone: string;
  status: OrderStatus;
  totalAmount: string;
  paidAmount: string;
  couponCode: string | null;
  discountAmount: string;
  notes: string | null;
  items: OrderItemDto[];
  createdAt: string;
  confirmedAt: string | null;
  deliveredAt: string | null;
}
export type UserRole = 'admin' | 'marketing' | 'vendedor' | 'taller';

export type CouponType = 'percent' | 'fixed';

export interface CouponDto {
  id: string;
  code: string;
  type: CouponType;
  value: string;
  minimumAmount: string;
  usageLimit: number | null;
  usedCount: number;
  startsAt: string | null;
  expiresAt: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDto {
  id: string;
  slug: string;
  name: string;
  imageUrl: string | null;
  sortOrder: number;
}

export interface ProductVariantDto {
  id: string;
  size: string;
  color: string;
  sku: string;
  stock: number;
  priceOverride: string | null;
}

export type SaleMode = 'stock' | 'custom';

export interface ProductDto {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  basePrice: string;
  isOnSale: boolean;
  isActive: boolean;
  mainImageUrl: string;
  galleryImages: string[];
  saleMode: SaleMode;
  minQuantity: number | null;
  sizeGuideUrl: string | null;
  referenceSize: string | null;
  fabric: string | null;
  collar: string | null;
  finish: string | null;
  category: CategoryDto;
  variants: ProductVariantDto[];
}

export interface SessionUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  avatarUrl: string | null;
}

export interface LoginResponse {
  accessToken: string;
  user: SessionUser;
}

/** Payload de creacion/edicion de producto (admin). */
export interface ProductInput {
  name: string;
  description?: string;
  basePrice: string;
  categoryId: string;
  isOnSale: boolean;
  isActive: boolean;
  mainImageUrl: string;
  galleryImages: string[];
  saleMode: SaleMode;
  minQuantity?: number | null;
  sizeGuideUrl?: string | null;
  referenceSize?: string;
  fabric?: string;
  collar?: string;
  finish?: string;
  variants: {
    id?: string;
    size: string;
    color: string;
    stock: number;
    priceOverride?: string | null;
  }[];
}

export interface WhatsAppReservation {
  productName: string;
  category: string;
  size?: string;
  color?: string;
  price: string;
  url: string;
}

/** Mensaje para cotizar un producto a pedido: no exige talla ni color. */
export function buildWhatsAppQuoteMessage(r: {
  productName: string;
  category: string;
  price: string;
  minQuantity: number | null;
  url: string;
}): string {
  return [
    'Hola Phaway, quiero cotizar este modelo personalizado:',
    '',
    `Producto: ${r.productName}`,
    `Categoria: ${r.category}`,
    `Precio referencial: desde S/ ${r.price}`,
    ...(r.minQuantity ? [`Pedido minimo: ${r.minQuantity} unidades`] : []),
    `Link: ${r.url}`,
    '',
    'Quisiera los pasos para cotizar para mi equipo.',
  ].join('\n');
}

/** Mensaje prellenado de "Reservar por WhatsApp" (plan, seccion 11). */
export function buildWhatsAppReservationMessage(r: WhatsAppReservation): string {
  return [
    'Hola Phaway, quiero reservar este producto:',
    '',
    `Producto: ${r.productName}`,
    `Categoria: ${r.category}`,
    `Talla: ${r.size ?? 'por confirmar'}`,
    `Color: ${r.color ?? 'por confirmar'}`,
    `Precio: S/ ${r.price}`,
    `Link: ${r.url}`,
    '',
    'Me confirman disponibilidad y los pasos para la compra. Gracias.',
  ].join('\n');
}

export function buildWhatsAppUrl(message: string, phone = WHATSAPP_SALES_NUMBER): string {
  return `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
}

/** Guia de tallas unica, global para toda la tienda. */
export interface SizeGuide {
  url: string | null;
  updatedAt: string | null;
}

/** Video del proceso que se muestra en el inicio (se sube desde el panel). */
export interface HomeVideo {
  url: string | null;
  posterUrl: string | null;
  updatedAt: string | null;
}

/** Usuario del panel visto desde la lista admin. */
export interface AdminUserDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  createdAt: string;
}

/** Invitacion pendiente (token aun no consumido). */
export interface PendingInvitationDto {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  expiresAt: string;
  createdAt: string;
  invitedBy: { id: string; name: string; email: string };
}

// ---------- Analytics ----------

export interface DailySalesPoint {
  /** YYYY-MM-DD en UTC Peru (America/Lima). */
  date: string;
  orders: number;
  revenue: string;
}

export interface TopProductRow {
  productId: string;
  name: string;
  slug: string;
  unitsSold: number;
  revenue: string;
}

export interface OrdersByStatusRow {
  status: OrderStatus;
  count: number;
}

export interface RevenueByCategoryRow {
  categoryId: string;
  name: string;
  revenue: string;
}

export interface LowStockRow {
  productId: string;
  productName: string;
  slug: string;
  variantId: string;
  size: string;
  color: string;
  stock: number;
}

export interface DashboardKpis {
  /** Pedidos confirmados hoy (00:00 local a ahora). */
  ordersToday: number;
  /** Ingresos confirmados + entregados del mes en curso. */
  revenueThisMonth: string;
  /** Pedidos en estado `pending`. */
  pendingOrders: number;
  /** Variantes activas con stock <= threshold. */
  lowStockCount: number;
}

// ---------- Clientes (derivados de pedidos en Fase 1) ----------

export type CustomerTier = 'new' | 'recurring' | 'vip';

/** Resumen de cliente derivado de los pedidos. `phone` es la clave natural. */
export interface CustomerSummaryDto {
  phone: string;
  name: string;
  totalOrders: number;
  totalSpent: string;
  firstOrderAt: string;
  lastOrderAt: string;
  tier: CustomerTier;
}

export interface CustomerOrderDto {
  id: string;
  orderNumber: string;
  status: OrderStatus;
  totalAmount: string;
  paidAmount: string;
  createdAt: string;
}

export interface CustomerDetailDto extends CustomerSummaryDto {
  orders: CustomerOrderDto[];
}

// ---------- Libro de Reclamaciones ----------

export interface ComplaintInput {
  type: 'reclamo' | 'queja';
  firstName: string;
  lastName: string;
  documentType: string;
  documentNumber: string;
  phone: string;
  email: string;
  department: string;
  province: string;
  district: string;
  address: string;
  responseChannel: string;
  purchaseChannel: string;
  claimedAmount: string;
  productDetail: string;
  reason: string;
  subReason: string;
  detail: string;
  consumerRequest: string;
  secondLastName?: string;
  addressReference?: string;
  guardianName?: string;
  orderNumber?: string;
  isMinor: boolean;
  acceptsPrivacy: boolean;
}

export interface ComplaintReceiptDto {
  code: string;
  createdAt: string;
  dueAt: string;
}

export interface ComplaintDto extends Omit<ComplaintInput, 'acceptsPrivacy'>, ComplaintReceiptDto {
  id: string;
  number: number;
  response: string | null;
  answeredAt: string | null;
}

export const PERU_DEPARTMENTS = [
  'Amazonas',
  'Áncash',
  'Apurímac',
  'Arequipa',
  'Ayacucho',
  'Cajamarca',
  'Callao',
  'Cusco',
  'Huancavelica',
  'Huánuco',
  'Ica',
  'Junín',
  'La Libertad',
  'Lambayeque',
  'Lima',
  'Loreto',
  'Madre de Dios',
  'Moquegua',
  'Pasco',
  'Piura',
  'Puno',
  'San Martín',
  'Tacna',
  'Tumbes',
  'Ucayali',
] as const;

export interface TeamInput {
  name: string;
  logoUrl?: string | null;
  photoUrl?: string | null;
  city?: string | null;
  department?: string | null;
}

export interface TeamDto {
  id: string;
  name: string;
  logoUrl: string | null;
  photoUrl: string | null;
  city: string | null;
  department: string | null;
}
