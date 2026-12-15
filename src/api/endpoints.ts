export const ENDPOINTS = {
  AUTH: {
    LOGIN: '/api/auth/login',
    REGISTER: '/api/auth/register',
    REFRESH: '/api/auth/refresh',
  },
  TABLES: {
    SEARCH: '/api/tables/search',
    DETAIL: (id: number) => `/api/tables/${id}`,
    CREATE: '/api/tables/create',
    BY_ID: (id: number) => `/api/tables/${id}`,
    UPDATE_STATUS: (id: number) => `/api/tables/${id}/status`,
    TRANSFER: (id: number) => `/api/tables/${id}/transfer`,
    BIND_DEVICE: '/api/tables/bind-device',
    UNBIND_DEVICE: (id: number) => `/api/tables/${id}/device`,
    DEVICE_LOGS: '/api/tables/device-logs',
  },
  FLOORS: {
    BASE: '/api/floors',
    BY_ID: (id: number) => `/api/floors/${id}`,
  },
  MENU: {
    CATEGORIES: '/api/menu/categories',
    LIST: '/api/menu',
    BY_CATEGORY: '/api/menu/by-category',
    SEARCH: '/api/menu/search',
    DETAIL: (id: number) => `/api/menu/${id}`,
  },
  ORDERS: {
    BASE: '/api/orders',
    DETAIL: (id: number) => `/api/orders/${id}`,
    ADD_ITEM: (id: number) => `/api/orders/${id}/items`,
    REQUEST_PAYMENT: (id: number) => `/api/orders/${id}/request-payment`,
  },
  KITCHEN: {
    UPDATE_ITEM_STATUS: (id: number) => `/api/kitchen/items/${id}/status`,
  },
  PAYMENTS: {
    CHECKOUT: '/api/payments/checkout',
    SEARCH: '/api/payments/search',
    REPORT: '/api/payments/report',
  },
  USERS: {
    SEARCH: '/api/users/search',
    ROLES: '/api/users/roles',
    CREATE: '/api/users',
    BY_ID: (id: number) => `/api/users/${id}`,
    UPDATE_ROLE: (id: number) => `/api/users/${id}/role`,
    RESET_STAFF_CODE: (id: number) => `/api/users/${id}/reset-staff-code`,
    CHANGE_PASSWORD: (id: number) => `/api/users/${id}/password`,
    ME: '/api/users/me',
    MY_PASSWORD: '/api/users/me/password',
  },
} as const;
