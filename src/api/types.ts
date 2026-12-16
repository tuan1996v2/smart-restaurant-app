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
  staffCode?: string | null;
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
  staffCode?: string | null;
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

export type TableStatus = 'AVAILABLE' | 'OCCUPIED' | 'RESERVED' | 'LOCKED';

export interface TableResponse {
  id: number;
  code: string;
  name: string;
  area: string;
  capacity: number;
  status: TableStatus;
  statusLabel: string;
  activeOrderId?: number | null;
  paymentRequested?: boolean;
  deviceBound?: boolean;
  boundDeviceId?: string | null;
  boundDeviceName?: string | null;
  boundByName?: string | null;
  boundAt?: string | null;
}

export interface BindTableDeviceRequest {
  tableCode: string;
  staffCode: string;
  deviceId: string;
  deviceName?: string;
  force?: boolean;
}

export interface TableDeviceBindingResponse {
  tableId: number;
  tableCode: string;
  tableName: string;
  area: string;
  capacity: number;
  status: TableStatus;
  statusLabel: string;
  activeOrderId?: number | null;
  paymentRequested?: boolean;
  deviceId: string;
  deviceName: string;
  deviceToken: string;
  boundByStaffCode: string;
  boundByName: string;
  boundAt: string;
}

export type TableDeviceAction = 'BIND' | 'REBIND' | 'FORCE_TAKEOVER' | 'UNBIND' | 'AUTO_UNBIND';

export interface TableDeviceLogResponse {
  id: number;
  tableId: number;
  tableCode: string;
  action: TableDeviceAction;
  actionLabel: string;
  deviceId?: string | null;
  deviceName?: string | null;
  previousDeviceId?: string | null;
  actorUserId?: number | null;
  actorUsername?: string | null;
  actorName?: string | null;
  actorStaffCode?: string | null;
  note?: string | null;
  createdAt: string;
}

export interface CreateTableRequest {
  code: string;
  name: string;
  area: string;
  capacity: number;
}

export interface TransferTableRequest {
  toTableId: number;
}

export interface FloorResponse {
  id: number;
  code: string;
  name: string;
  sortOrder: number;
  tableCount: number;
}

export interface FloorRequest {
  code: string;
  name: string;
  sortOrder: number;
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
  imageUrl?: string | null;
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
  paymentRequested?: boolean;
  paymentRequestedAt?: string | null;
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

export interface KitchenQueueItemResponse {
  id: number;
  orderId: number;
  orderCode?: string | null;
  tableId?: number | null;
  tableCode?: string | null;
  tableName?: string | null;
  area?: string | null;
  menuItemId: number;
  itemName: string;
  quantity: number;
  note?: string | null;
  imageUrl?: string | null;
  kitchenStatus: KitchenItemStatus;
  kitchenStatusLabel?: string | null;
  orderedAt?: string | null;
  waitMinutes: number;
}

export interface KitchenBatchResponse {
  menuItemId: number;
  itemName: string;
  kitchenStatus: KitchenItemStatus;
  kitchenStatusLabel?: string | null;
  totalQuantity: number;
  orderCount: number;
  oldestOrderedAt?: string | null;
  maxWaitMinutes: number;
  items: KitchenQueueItemResponse[];
}

export interface BatchKitchenStatusRequest {
  orderItemIds: number[];
  status: KitchenItemStatus;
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

export interface DailyRevenueResponse {
  reportDate: string;
  totalOrders: number;
  totalRevenue: number;
}

export interface TopMenuItemResponse {
  menuItemId: number;
  itemName: string;
  totalQuantity: number;
  totalRevenue: number;
}

export interface VietQrResponse {
  orderId: number;
  orderCode: string;
  subtotal: number;
  vatAmount: number;
  discountAmount: number;
  finalAmount: number;
  bankId: string;
  accountNo: string;
  accountName: string;
  addInfo: string;
  qrCodeUrl: string;
}

export interface MenuItemRequest {
  categoryId: number;
  code: string;
  name: string;
  price: number;
  imageUrl?: string;
  description?: string;
  status?: MenuItemStatus;
}

export interface CategoryRequest {
  name: string;
  sortOrder: number;
  active: boolean;
}

export interface IngredientResponse {
  id: number;
  code: string;
  name: string;
  unit: string;
  quantity: number;
  minThreshold: number;
  costPrice: number;
  lowStock: boolean;
}

export interface IngredientRequest {
  code: string;
  name: string;
  unit: string;
  quantity: number;
  minThreshold: number;
  costPrice: number;
}

export interface AdjustStockRequest {
  delta: number;
  reason?: string;
}

export type RealtimeChannel = 'ALL' | 'KITCHEN' | 'CASHIER';

export type RealtimeEventName =
  | 'CONNECTED'
  | 'ORDER_CREATED'
  | 'ORDER_ITEM_ADDED'
  | 'ORDER_ITEM_CANCELLED'
  | 'ORDER_CANCELLED'
  | 'PAYMENT_REQUESTED'
  | 'PAYMENT_COMPLETED';
