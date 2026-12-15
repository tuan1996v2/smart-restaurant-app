export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  timestamp?: string;
}

export interface PageResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

export type Role = 'ADMIN' | 'MANAGER' | 'CASHIER' | 'CHEF' | 'WAITER' | 'STAFF';

export interface AuthResponse {
  accessToken: string;
  userId?: number;
  username: string;
  fullName: string;
  phone?: string | null;
  role: Role;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface RegisterRequest {
  username: string;
  password: string;
  fullName: string;
  phone?: string;
  otp: string;
}

export interface ChangePasswordRequest {
  oldPassword: string;
  newPassword: string;
  otp: string;
}

export interface UpdateProfileRequest {
  fullName: string;
  phone?: string;
}

export interface UserResponse {
  id: number;
  username: string;
  fullName: string;
  phone?: string | null;
  role: Role;
  roleLabel: string;
  active: boolean;
}

export interface RoleResponse {
  code: Role;
  label: string;
}

export interface CreateStaffRequest {
  username: string;
  password: string;
  fullName: string;
  phone?: string;
  role: Role;
}

export interface UserSearchParams {
  keyword?: string;
  role?: Role;
  active?: boolean;
  page?: number;
  size?: number;
}

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED';

export interface TableResponse {
  id: number;
  code: string;
  name: string;
  area: string;
  capacity: number;
  status: TableStatus;
  statusLabel: string;
}

export interface TableSearchParams {
  keyword?: string;
  area?: string;
  minCapacity?: number;
  status?: TableStatus;
  page?: number;
  size?: number;
}

export interface CategoryResponse {
  id: number;
  name: string;
  sortOrder: number;
  active: boolean;
}

export type MenuItemStatus = 'AVAILABLE' | 'SOLD_OUT';

export interface MenuItemResponse {
  id: number;
  categoryId: number;
  categoryName: string;
  code: string;
  name: string;
  price: number;
  imageUrl?: string | null;
  description?: string | null;
  status: MenuItemStatus;
  statusLabel: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface MenuSearchParams {
  keyword?: string;
  categoryId?: number;
  minPrice?: number;
  maxPrice?: number;
  status?: MenuItemStatus;
  page?: number;
  size?: number;
}

export type OrderStatus = 'OPEN' | 'PAID' | 'CANCELLED';

export type KitchenItemStatus = 'PENDING' | 'COOKING' | 'READY' | 'SERVED';

export interface OrderItemResponse {
  id: number;
  menuItemId: number;
  itemName: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  note?: string | null;
  kitchenStatus?: KitchenItemStatus;
  kitchenStatusLabel?: string;
}

export interface OrderResponse {
  id: number;
  orderCode: string;
  tableId: number;
  tableName?: string | null;
  status: OrderStatus;
  statusLabel: string;
  totalAmount: number;
  createdAt?: string;
  items: OrderItemResponse[];
}

export interface CreateOrderItemRequest {
  menuItemId: number;
  quantity: number;
  note?: string;
}

export interface CreateOrderRequest {
  tableId: number;
  items: CreateOrderItemRequest[];
}

export interface OrderSearchParams {
  tableId?: number;
  status?: OrderStatus;
  page?: number;
  size?: number;
}

export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'CARD';

export interface CheckoutRequest {
  orderId: number;
  method: PaymentMethod;
  vatPercent?: number;
  discountAmount?: number;
}

export interface PaymentResponse {
  id: number;
  orderId: number;
  subtotal: number;
  vatAmount: number;
  discountAmount: number;
  finalAmount: number;
  method: PaymentMethod;
  methodLabel: string;
  createdAt?: string;
}

export interface PaymentSearchParams {
  orderId?: number;
  method?: PaymentMethod;
  minAmount?: number;
  maxAmount?: number;
  page?: number;
  size?: number;
}

export interface RevenueByMethodResponse {
  method: PaymentMethod | string;
  totalOrders: number;
  totalRevenue: number;
}
