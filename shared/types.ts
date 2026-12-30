// Types partagés entre l'API (server/) et l'interface (src/).
export type Gender = 'homme' | 'femme' | 'mixte';

export type OrderStatus = 'PENDING' | 'CONFIRMED' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentMethod = 'CASH_ON_DELIVERY' | 'MOBILE_MONEY' | 'WHATSAPP';
export type PaymentStatus = 'UNPAID' | 'PAID' | 'REFUNDED';
export type ReviewStatus = 'PENDING' | 'APPROVED' | 'REJECTED';
export type Role = 'ADMIN' | 'CUSTOMER';

export interface OlfactiveNotes {
  top?: string[];
  heart?: string[];
  base?: string[];
}

export interface ProductDTO {
  id: string;
  reference: string;
  slug: string;
  name: string;
  brand: string;
  description: string;
  notes: OlfactiveNotes | null;
  categoryId: string;
  category: { id: string; slug: string; name: string };
  gender: Gender;
  volume: string;
  price: number | null;
  comparePrice: number | null;
  stock: number;
  trackStock: boolean;
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  isBestseller: boolean;
  isPromo: boolean;
  images: string[];
  illustrationOnly: boolean;
  needsReview: boolean;
  sortOrder: number;
  createdAt: string;
  salesCount: number;
  rating: { average: number; count: number };
}

export interface CategoryDTO {
  id: string;
  slug: string;
  name: string;
  description: string;
  image: string | null;
  sortOrder: number;
  isActive: boolean;
  productCount: number;
}

export interface OrderItemDTO {
  id: string;
  productId: string | null;
  productReference: string;
  productName: string;
  unitPrice: number | null;
  quantity: number;
  lineTotal: number | null;
  image?: string | null;
}

export interface OrderDTO {
  id: string;
  reference: string;
  status: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  customerName: string;
  customerPhone: string;
  customerEmail: string | null;
  address: string;
  city: string;
  deliveryInstructions: string | null;
  deliveryFee: number;
  deliveryFeeKnown: boolean;
  subtotal: number;
  discount: number;
  total: number;
  items: OrderItemDTO[];
  note: string | null;
  cancelReason: string | null;
  confirmedAt: string | null;
  deliveredAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewDTO {
  id: string;
  productId: string;
  authorName: string;
  rating: number;
  comment: string;
  status: ReviewStatus;
  createdAt: string;
}

export interface PromoOfferDTO {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  badge: string;
  price: number | null;
  productId: string | null;
  image: string | null;
  endsAt: string | null;
  isActive: boolean;
  sortOrder: number;
}

export interface PromoContentDTO {
  id: string;
  title: string;
  platform: string;
  url: string;
  thumbnail: string | null;
  caption: string;
  isActive: boolean;
  sortOrder: number;
}

export interface UserDTO {
  id: string;
  email: string;
  role: Role;
  name: string | null;
  phone: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pages: number;
}

export interface ProductListResponse extends Paginated<ProductDTO> {
  brands: Array<{ name: string; count: number }>;
  priceRange: { min: number; max: number };
}
