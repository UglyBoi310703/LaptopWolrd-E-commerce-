// Mock data for Admin Dashboard

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
  revenueGrowth: number;
  ordersGrowth: number;
  customersGrowth: number;
}

export interface RevenueData {
  month: string;
  revenue: number;
  orders: number;
}

export interface RecentOrder {
  id: string;
  customer: string;
  products: string;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  date: string;
}

export interface LowStockProduct {
  id: string;
  name: string;
  image: string;
  category: string;
  stock: number;
  price: number;
  sold: number;
}

export const dashboardStats: DashboardStats = {
  totalRevenue: 1250000000,
  totalOrders: 2847,
  totalCustomers: 1523,
  pendingOrders: 42,
  revenueGrowth: 12.5,
  ordersGrowth: 8.3,
  customersGrowth: 15.7,
};

export const revenueData: RevenueData[] = [
  { month: 'T1', revenue: 85000000, orders: 234 },
  { month: 'T2', revenue: 92000000, orders: 267 },
  { month: 'T3', revenue: 88000000, orders: 245 },
  { month: 'T4', revenue: 105000000, orders: 289 },
  { month: 'T5', revenue: 98000000, orders: 276 },
  { month: 'T6', revenue: 115000000, orders: 312 },
  { month: 'T7', revenue: 128000000, orders: 342 },
  { month: 'T8', revenue: 132000000, orders: 358 },
  { month: 'T9', revenue: 145000000, orders: 387 },
  { month: 'T10', revenue: 152000000, orders: 405 },
  { month: 'T11', revenue: 168000000, orders: 438 },
  { month: 'T12', revenue: 142000000, orders: 294 },
];

export const recentOrders: RecentOrder[] = [
  {
    id: 'ORD001',
    customer: 'Nguyễn Văn A',
    products: 'MacBook Pro M5, AirPods Pro',
    total: 45900000,
    status: 'delivered',
    date: '2025-11-28',
  },
  {
    id: 'ORD002',
    customer: 'Trần Thị B',
    products: 'Samsung Galaxy Fold 7',
    total: 38900000,
    status: 'shipped',
    date: '2025-11-28',
  },
  {
    id: 'ORD003',
    customer: 'Lê Văn C',
    products: 'Sony WH-1000XM5',
    total: 8900000,
    status: 'processing',
    date: '2025-11-27',
  },
  {
    id: 'ORD004',
    customer: 'Phạm Thị D',
    products: 'iPhone 17 Pro Max',
    total: 33900000,
    status: 'pending',
    date: '2025-11-27',
  },
  {
    id: 'ORD005',
    customer: 'Hoàng Văn E',
    products: 'Dell XPS 15, Logitech MX Master',
    total: 42500000,
    status: 'delivered',
    date: '2025-11-26',
  },
];

export const lowStockProducts: LowStockProduct[] = [
  {
    id: 'PRD001',
    name: 'iPhone 17 Pro Max 256GB',
    image: '/placeholder.svg',
    category: 'Smartphone',
    stock: 5,
    price: 33900000,
    sold: 156,
  },
  {
    id: 'PRD002',
    name: 'MacBook Pro M5 16" 512GB',
    image: '/placeholder.svg',
    category: 'Laptop',
    stock: 3,
    price: 42900000,
    sold: 89,
  },
  {
    id: 'PRD003',
    name: 'Samsung Galaxy Fold 7',
    image: '/placeholder.svg',
    category: 'Smartphone',
    stock: 7,
    price: 38900000,
    sold: 67,
  },
  {
    id: 'PRD004',
    name: 'Sony WH-1000XM5',
    image: '/placeholder.svg',
    category: 'Audio',
    stock: 4,
    price: 8900000,
    sold: 234,
  },
  {
    id: 'PRD005',
    name: 'Apple Watch Ultra 2',
    image: '/placeholder.svg',
    category: 'Smartwatch',
    stock: 6,
    price: 21900000,
    sold: 123,
  },
];

export const categoryData = [
  { name: 'Laptop', value: 385, color: 'hsl(var(--accent))' },
  { name: 'Smartphone', value: 542, color: 'hsl(142 71% 45%)' },
  { name: 'Audio', value: 298, color: 'hsl(38 92% 50%)' },
  { name: 'Gaming', value: 167, color: 'hsl(221 83% 53%)' },
  { name: 'Smartwatch', value: 234, color: 'hsl(280 100% 70%)' },
];

// Order Management Data

export interface OrderStatusTimeline {
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  timestamp: string;
  note?: string;
}

export interface AdminOrderItem {
  id: string;
  productId: string;
  productName: string;
  productImage: string;
  quantity: number;
  price: number;
  subtotal: number;
}

export interface AdminOrder {
  id: string;
  orderNumber: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  items: AdminOrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  shippingAddress: {
    fullName: string;
    phone: string;
    address: string;
    city: string;
    district: string;
    ward: string;
  };
  paymentMethod: string;
  paymentStatus: 'unpaid' | 'paid' | 'refunded';
  notes?: string;
  createdAt: string;
  updatedAt: string;
  timeline: OrderStatusTimeline[];
}

export const adminOrders: AdminOrder[] = [
  {
    id: 'ORD001',
    orderNumber: 'ORD-2025-001',
    customerName: 'Nguyễn Văn A',
    customerEmail: 'nguyenvana@email.com',
    customerPhone: '0912345678',
    status: 'delivered',
    items: [
      {
        id: 'ITEM001',
        productId: 'PRD001',
        productName: 'MacBook Pro M5 16" 512GB',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 42900000,
        subtotal: 42900000,
      },
      {
        id: 'ITEM002',
        productId: 'PRD010',
        productName: 'AirPods Pro (2nd Gen)',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 3000000,
        subtotal: 3000000,
      },
    ],
    subtotal: 45900000,
    shipping: 0,
    tax: 3500000,
    total: 49400000,
    shippingAddress: {
      fullName: 'Nguyễn Văn A',
      phone: '0912345678',
      address: '123 Đường Lê Lợi',
      city: 'Hà Nội',
      district: 'Hoàn Kiếm',
      ward: 'Tràng Tiền',
    },
    paymentMethod: 'CREDIT_CARD',
    paymentStatus: 'paid',
    notes: 'Giao cẩn thận, khách hàng đã thanh toán',
    createdAt: '2025-11-25T08:30:00Z',
    updatedAt: '2025-11-28T14:20:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-25T08:30:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-25T10:15:00Z',
        note: 'Đơn hàng đã được xác nhận',
      },
      {
        status: 'shipped',
        timestamp: '2025-11-26T09:00:00Z',
        note: 'Bàn giao cho đơn vị vận chuyển GHN',
      },
      {
        status: 'delivered',
        timestamp: '2025-11-28T14:20:00Z',
        note: 'Khách hàng đã nhận hàng',
      },
    ],
  },
  {
    id: 'ORD002',
    orderNumber: 'ORD-2025-002',
    customerName: 'Trần Thị B',
    customerEmail: 'tranthib@email.com',
    customerPhone: '0987654321',
    status: 'shipped',
    items: [
      {
        id: 'ITEM003',
        productId: 'PRD002',
        productName: 'Samsung Galaxy Fold 7',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 38900000,
        subtotal: 38900000,
      },
    ],
    subtotal: 38900000,
    shipping: 50000,
    tax: 2900000,
    total: 41850000,
    shippingAddress: {
      fullName: 'Trần Thị B',
      phone: '0987654321',
      address: '456 Đường Trần Hưng Đạo',
      city: 'TP. Hồ Chí Minh',
      district: '1',
      ward: 'Bến Nghé',
    },
    paymentMethod: 'BANK_TRANSFER',
    paymentStatus: 'paid',
    notes: 'Khách yêu cầu giao gấp',
    createdAt: '2025-11-27T14:00:00Z',
    updatedAt: '2025-11-28T10:30:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-27T14:00:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-27T15:30:00Z',
        note: 'Đơn hàng đã được xác nhận',
      },
      {
        status: 'shipped',
        timestamp: '2025-11-28T10:30:00Z',
        note: 'Bàn giao cho đơn vị vận chuyển Viettel Post',
      },
    ],
  },
  {
    id: 'ORD003',
    orderNumber: 'ORD-2025-003',
    customerName: 'Lê Văn C',
    customerEmail: 'levanc@email.com',
    customerPhone: '0901234567',
    status: 'processing',
    items: [
      {
        id: 'ITEM004',
        productId: 'PRD003',
        productName: 'Sony WH-1000XM5',
        productImage: '/placeholder.svg',
        quantity: 2,
        price: 8900000,
        subtotal: 17800000,
      },
    ],
    subtotal: 17800000,
    shipping: 30000,
    tax: 1400000,
    total: 19230000,
    shippingAddress: {
      fullName: 'Lê Văn C',
      phone: '0901234567',
      address: '789 Đường Nguyễn Huệ',
      city: 'Đà Nẵng',
      district: 'Hải Châu',
      ward: 'Thạch Thang',
    },
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'unpaid',
    notes: '',
    createdAt: '2025-11-27T16:45:00Z',
    updatedAt: '2025-11-28T09:15:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-27T16:45:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-28T09:15:00Z',
        note: 'Đang chuẩn bị hàng để giao',
      },
    ],
  },
  {
    id: 'ORD004',
    orderNumber: 'ORD-2025-004',
    customerName: 'Phạm Thị D',
    customerEmail: 'phamthid@email.com',
    customerPhone: '0922334455',
    status: 'pending',
    items: [
      {
        id: 'ITEM005',
        productId: 'PRD001',
        productName: 'iPhone 17 Pro Max 256GB',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 33900000,
        subtotal: 33900000,
      },
    ],
    subtotal: 33900000,
    shipping: 0,
    tax: 2600000,
    total: 36500000,
    shippingAddress: {
      fullName: 'Phạm Thị D',
      phone: '0922334455',
      address: '321 Đường Lý Thái Tổ',
      city: 'Hải Phòng',
      district: 'Hồng Bàng',
      ward: 'Cát Dài',
    },
    paymentMethod: 'CREDIT_CARD',
    paymentStatus: 'unpaid',
    notes: 'Chờ thanh toán từ khách',
    createdAt: '2025-11-28T10:00:00Z',
    updatedAt: '2025-11-28T10:00:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-28T10:00:00Z',
        note: 'Đơn hàng được tạo',
      },
    ],
  },
  {
    id: 'ORD005',
    orderNumber: 'ORD-2025-005',
    customerName: 'Hoàng Văn E',
    customerEmail: 'hoangvane@email.com',
    customerPhone: '0933445566',
    status: 'cancelled',
    items: [
      {
        id: 'ITEM006',
        productId: 'PRD004',
        productName: 'Dell XPS 15 OLED',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 35000000,
        subtotal: 35000000,
      },
      {
        id: 'ITEM007',
        productId: 'PRD011',
        productName: 'Logitech MX Master 3S',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 7500000,
        subtotal: 7500000,
      },
    ],
    subtotal: 42500000,
    shipping: 50000,
    tax: 3300000,
    total: 45850000,
    shippingAddress: {
      fullName: 'Hoàng Văn E',
      phone: '0933445566',
      address: '654 Đường Phan Bội Châu',
      city: 'Cần Thơ',
      district: 'Ninh Kiều',
      ward: 'An Khánh',
    },
    paymentMethod: 'CREDIT_CARD',
    paymentStatus: 'refunded',
    notes: 'Khách hàng hủy đơn do không cần',
    createdAt: '2025-11-24T11:30:00Z',
    updatedAt: '2025-11-26T13:45:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-24T11:30:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'cancelled',
        timestamp: '2025-11-26T13:45:00Z',
        note: 'Khách hàng hủy đơn hàng',
      },
    ],
  },
  {
    id: 'ORD006',
    orderNumber: 'ORD-2025-006',
    customerName: 'Vũ Thị F',
    customerEmail: 'vuthif@email.com',
    customerPhone: '0944556677',
    status: 'delivered',
    items: [
      {
        id: 'ITEM008',
        productId: 'PRD005',
        productName: 'Apple Watch Ultra 2',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 21900000,
        subtotal: 21900000,
      },
    ],
    subtotal: 21900000,
    shipping: 0,
    tax: 1700000,
    total: 23600000,
    shippingAddress: {
      fullName: 'Vũ Thị F',
      phone: '0944556677',
      address: '987 Đường Tây Sơn',
      city: 'Hà Nội',
      district: 'Đống Đa',
      ward: 'Quang Trung',
    },
    paymentMethod: 'BANK_TRANSFER',
    paymentStatus: 'paid',
    createdAt: '2025-11-20T09:00:00Z',
    updatedAt: '2025-11-23T16:30:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-20T09:00:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-20T11:00:00Z',
        note: 'Đơn hàng đã được xác nhận',
      },
      {
        status: 'shipped',
        timestamp: '2025-11-21T14:00:00Z',
        note: 'Bàn giao cho đơn vị vận chuyển',
      },
      {
        status: 'delivered',
        timestamp: '2025-11-23T16:30:00Z',
        note: 'Khách hàng đã nhận hàng',
      },
    ],
  },
  {
    id: 'ORD007',
    orderNumber: 'ORD-2025-007',
    customerName: 'Đặng Văn G',
    customerEmail: 'dangvang@email.com',
    customerPhone: '0955667788',
    status: 'shipped',
    items: [
      {
        id: 'ITEM009',
        productId: 'PRD012',
        productName: 'ASUS ROG Gaming Laptop',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 45000000,
        subtotal: 45000000,
      },
    ],
    subtotal: 45000000,
    shipping: 50000,
    tax: 3500000,
    total: 48550000,
    shippingAddress: {
      fullName: 'Đặng Văn G',
      phone: '0955667788',
      address: '111 Đường Hoàng Văn Thụ',
      city: 'Bình Dương',
      district: 'Thủ Dầu Một',
      ward: 'Vĩnh Phú',
    },
    paymentMethod: 'CASH_ON_DELIVERY',
    paymentStatus: 'unpaid',
    createdAt: '2025-11-28T11:15:00Z',
    updatedAt: '2025-11-28T15:45:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-28T11:15:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-28T12:30:00Z',
        note: 'Đơn hàng đã được xác nhận',
      },
      {
        status: 'shipped',
        timestamp: '2025-11-28T15:45:00Z',
        note: 'Bàn giao cho đơn vị vận chuyển',
      },
    ],
  },
  {
    id: 'ORD008',
    orderNumber: 'ORD-2025-008',
    customerName: 'Bùi Thị H',
    customerEmail: 'buithih@email.com',
    customerPhone: '0966778899',
    status: 'processing',
    items: [
      {
        id: 'ITEM010',
        productId: 'PRD013',
        productName: 'iPad Pro 12.9" M4',
        productImage: '/placeholder.svg',
        quantity: 1,
        price: 32900000,
        subtotal: 32900000,
      },
    ],
    subtotal: 32900000,
    shipping: 30000,
    tax: 2500000,
    total: 35430000,
    shippingAddress: {
      fullName: 'Bùi Thị H',
      phone: '0966778899',
      address: '222 Đường Trần Phú',
      city: 'Hà Nội',
      district: 'Thanh Xuân',
      ward: 'Khương Trung',
    },
    paymentMethod: 'CREDIT_CARD',
    paymentStatus: 'paid',
    createdAt: '2025-11-28T07:30:00Z',
    updatedAt: '2025-11-28T09:45:00Z',
    timeline: [
      {
        status: 'pending',
        timestamp: '2025-11-28T07:30:00Z',
        note: 'Đơn hàng được tạo',
      },
      {
        status: 'processing',
        timestamp: '2025-11-28T09:45:00Z',
        note: 'Đang chuẩn bị hàng để giao',
      },
    ],
  },
];

// Customer Management Data

export type CustomerGroup = 'vip' | 'regular' | 'inactive' | 'new';
export type CustomerStatus = 'active' | 'inactive' | 'blocked';

export interface CustomerAddress {
  id: string;
  isDefault: boolean;
  fullName: string;
  phone: string;
  address: string;
  city: string;
  district: string;
  ward: string;
}

export interface CustomerOrderSummary {
  orderId: string;
  orderNumber: string;
  date: string;
  total: number;
  status: 'pending' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
}

export interface AdminCustomer {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  avatar?: string;
  group: CustomerGroup;
  status: CustomerStatus;
  totalSpent: number;
  totalOrders: number;
  lastOrderDate: string;
  joinDate: string;
  addresses: CustomerAddress[];
  recentOrders: CustomerOrderSummary[];
  notes?: string;
}

export const adminCustomers: AdminCustomer[] = [
  {
    id: 'CUST001',
    fullName: 'Nguyễn Văn A',
    email: 'nguyenvana@email.com',
    phone: '0912345678',
    avatar: '/placeholder.svg',
    group: 'vip',
    status: 'active',
    totalSpent: 245000000,
    totalOrders: 12,
    lastOrderDate: '2025-11-28',
    joinDate: '2024-01-15',
    addresses: [
      {
        id: 'ADDR001',
        isDefault: true,
        fullName: 'Nguyễn Văn A',
        phone: '0912345678',
        address: '123 Đường Lê Lợi',
        city: 'Hà Nội',
        district: 'Hoàn Kiếm',
        ward: 'Tràng Tiền',
      },
      {
        id: 'ADDR002',
        isDefault: false,
        fullName: 'Nguyễn Văn A',
        phone: '0912345678',
        address: '456 Đường Lý Thái Tổ',
        city: 'Hà Nội',
        district: 'Đống Đa',
        ward: 'Quang Trung',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD001',
        orderNumber: 'ORD-2025-001',
        date: '2025-11-28',
        total: 49400000,
        status: 'delivered',
      },
      {
        orderId: 'ORD098',
        orderNumber: 'ORD-2025-098',
        date: '2025-11-20',
        total: 35600000,
        status: 'delivered',
      },
    ],
    notes: 'Khách hàng VIP, mua hàng thường xuyên',
  },
  {
    id: 'CUST002',
    fullName: 'Trần Thị B',
    email: 'tranthib@email.com',
    phone: '0987654321',
    avatar: '/placeholder.svg',
    group: 'vip',
    status: 'active',
    totalSpent: 189000000,
    totalOrders: 9,
    lastOrderDate: '2025-11-28',
    joinDate: '2024-03-22',
    addresses: [
      {
        id: 'ADDR003',
        isDefault: true,
        fullName: 'Trần Thị B',
        phone: '0987654321',
        address: '456 Đường Trần Hưng Đạo',
        city: 'TP. Hồ Chí Minh',
        district: '1',
        ward: 'Bến Nghé',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD002',
        orderNumber: 'ORD-2025-002',
        date: '2025-11-28',
        total: 41850000,
        status: 'shipped',
      },
      {
        orderId: 'ORD087',
        orderNumber: 'ORD-2025-087',
        date: '2025-11-15',
        total: 28900000,
        status: 'delivered',
      },
    ],
  },
  {
    id: 'CUST003',
    fullName: 'Lê Văn C',
    email: 'levanc@email.com',
    phone: '0901234567',
    avatar: '/placeholder.svg',
    group: 'regular',
    status: 'active',
    totalSpent: 65000000,
    totalOrders: 4,
    lastOrderDate: '2025-11-27',
    joinDate: '2024-06-10',
    addresses: [
      {
        id: 'ADDR004',
        isDefault: true,
        fullName: 'Lê Văn C',
        phone: '0901234567',
        address: '789 Đường Nguyễn Huệ',
        city: 'Đà Nẵng',
        district: 'Hải Châu',
        ward: 'Thạch Thang',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD003',
        orderNumber: 'ORD-2025-003',
        date: '2025-11-27',
        total: 19230000,
        status: 'processing',
      },
    ],
  },
  {
    id: 'CUST004',
    fullName: 'Phạm Thị D',
    email: 'phamthid@email.com',
    phone: '0922334455',
    avatar: '/placeholder.svg',
    group: 'new',
    status: 'active',
    totalSpent: 36500000,
    totalOrders: 1,
    lastOrderDate: '2025-11-28',
    joinDate: '2025-11-15',
    addresses: [
      {
        id: 'ADDR005',
        isDefault: true,
        fullName: 'Phạm Thị D',
        phone: '0922334455',
        address: '321 Đường Lý Thái Tổ',
        city: 'Hải Phòng',
        district: 'Hồng Bàng',
        ward: 'Cát Dài',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD004',
        orderNumber: 'ORD-2025-004',
        date: '2025-11-28',
        total: 36500000,
        status: 'pending',
      },
    ],
  },
  {
    id: 'CUST005',
    fullName: 'Hoàng Văn E',
    email: 'hoangvane@email.com',
    phone: '0933445566',
    avatar: '/placeholder.svg',
    group: 'regular',
    status: 'inactive',
    totalSpent: 95000000,
    totalOrders: 5,
    lastOrderDate: '2025-10-15',
    joinDate: '2024-02-20',
    addresses: [
      {
        id: 'ADDR006',
        isDefault: true,
        fullName: 'Hoàng Văn E',
        phone: '0933445566',
        address: '654 Đường Phan Bội Châu',
        city: 'Cần Thơ',
        district: 'Ninh Kiều',
        ward: 'An Khánh',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD005',
        orderNumber: 'ORD-2025-005',
        date: '2025-10-15',
        total: 45850000,
        status: 'cancelled',
      },
    ],
    notes: 'Không hoạt động trong 1 tháng gần đây',
  },
  {
    id: 'CUST006',
    fullName: 'Vũ Thị F',
    email: 'vuthif@email.com',
    phone: '0944556677',
    avatar: '/placeholder.svg',
    group: 'regular',
    status: 'active',
    totalSpent: 72000000,
    totalOrders: 3,
    lastOrderDate: '2025-11-23',
    joinDate: '2024-08-05',
    addresses: [
      {
        id: 'ADDR007',
        isDefault: true,
        fullName: 'Vũ Thị F',
        phone: '0944556677',
        address: '987 Đường Tây Sơn',
        city: 'Hà Nội',
        district: 'Đống Đa',
        ward: 'Quang Trung',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD006',
        orderNumber: 'ORD-2025-006',
        date: '2025-11-23',
        total: 23600000,
        status: 'delivered',
      },
    ],
  },
  {
    id: 'CUST007',
    fullName: 'Đặng Văn G',
    email: 'dangvang@email.com',
    phone: '0955667788',
    avatar: '/placeholder.svg',
    group: 'regular',
    status: 'active',
    totalSpent: 48550000,
    totalOrders: 1,
    lastOrderDate: '2025-11-28',
    joinDate: '2025-11-20',
    addresses: [
      {
        id: 'ADDR008',
        isDefault: true,
        fullName: 'Đặng Văn G',
        phone: '0955667788',
        address: '111 Đường Hoàng Văn Thụ',
        city: 'Bình Dương',
        district: 'Thủ Dầu Một',
        ward: 'Vĩnh Phú',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD007',
        orderNumber: 'ORD-2025-007',
        date: '2025-11-28',
        total: 48550000,
        status: 'shipped',
      },
    ],
  },
  {
    id: 'CUST008',
    fullName: 'Bùi Thị H',
    email: 'buithih@email.com',
    phone: '0966778899',
    avatar: '/placeholder.svg',
    group: 'new',
    status: 'active',
    totalSpent: 35430000,
    totalOrders: 1,
    lastOrderDate: '2025-11-28',
    joinDate: '2025-11-25',
    addresses: [
      {
        id: 'ADDR009',
        isDefault: true,
        fullName: 'Bùi Thị H',
        phone: '0966778899',
        address: '222 Đường Trần Phú',
        city: 'Hà Nội',
        district: 'Thanh Xuân',
        ward: 'Khương Trung',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD008',
        orderNumber: 'ORD-2025-008',
        date: '2025-11-28',
        total: 35430000,
        status: 'processing',
      },
    ],
  },
  {
    id: 'CUST009',
    fullName: 'Trần Văn I',
    email: 'tradvani@email.com',
    phone: '0977889900',
    avatar: '/placeholder.svg',
    group: 'inactive',
    status: 'blocked',
    totalSpent: 150000000,
    totalOrders: 8,
    lastOrderDate: '2025-09-10',
    joinDate: '2023-05-12',
    addresses: [
      {
        id: 'ADDR010',
        isDefault: true,
        fullName: 'Trần Văn I',
        phone: '0977889900',
        address: '333 Đường Chương Dương',
        city: 'Hải Phòng',
        district: 'Hồng Bàng',
        ward: 'Chợ Dương',
      },
    ],
    recentOrders: [],
    notes: 'Tài khoản bị khóa do vi phạm chính sách',
  },
  {
    id: 'CUST010',
    fullName: 'Võ Thị J',
    email: 'vothij@email.com',
    phone: '0988990011',
    avatar: '/placeholder.svg',
    group: 'vip',
    status: 'active',
    totalSpent: 320000000,
    totalOrders: 15,
    lastOrderDate: '2025-11-27',
    joinDate: '2023-07-08',
    addresses: [
      {
        id: 'ADDR011',
        isDefault: true,
        fullName: 'Võ Thị J',
        phone: '0988990011',
        address: '444 Đường Sư Vạn Hạnh',
        city: 'TP. Hồ Chí Minh',
        district: '10',
        ward: 'Phường 13',
      },
      {
        id: 'ADDR012',
        isDefault: false,
        fullName: 'Võ Thị J',
        phone: '0988990011',
        address: '555 Đường Nguyễn Văn Trỗi',
        city: 'TP. Hồ Chí Minh',
        district: 'Bình Thạnh',
        ward: 'Phường 3',
      },
    ],
    recentOrders: [
      {
        orderId: 'ORD099',
        orderNumber: 'ORD-2025-099',
        date: '2025-11-27',
        total: 52000000,
        status: 'shipped',
      },
    ],
    notes: 'Top customer, yêu cầu hỗ trợ ưu tiên',
  },
];

// ============ FLASH SALE DATA ============
export type FlashSaleStatus = 'active' | 'upcoming' | 'ended';

export interface FlashSaleProduct {
  productId: string;
  productName: string;
  originalPrice: number;
  discountPrice: number;
  discountPercent: number;
  stock: number;
  sold: number;
  image: string;
}

export interface FlashSale {
  id: string;
  name: string;
  description: string;
  status: FlashSaleStatus;
  startDate: string;
  endDate: string;
  startTime: string;
  endTime: string;
  discountType: 'percentage' | 'fixed';
  discountValue: number;
  products: FlashSaleProduct[];
  totalProducts: number;
  totalRevenue: number;
  views: number;
  clicks: number;
  featured: boolean;
  createdDate: string;
}

export const adminFlashSales: FlashSale[] = [
  {
    id: 'FLASH001',
    name: 'Mega Sale - Khuyến mãi lớn đầu mùa',
    description: 'Giảm giá đến 70% cho các sản phẩm điện tử hàng đầu',
    status: 'active',
    startDate: '2025-11-28',
    endDate: '2025-11-30',
    startTime: '00:00',
    endTime: '23:59',
    discountType: 'percentage',
    discountValue: 30,
    products: [
      {
        productId: 'PROD001',
        productName: 'Laptop Dell XPS 13',
        originalPrice: 25000000,
        discountPrice: 17500000,
        discountPercent: 30,
        stock: 50,
        sold: 12,
        image: '/placeholder.svg',
      },
      {
        productId: 'PROD002',
        productName: 'iPhone 15 Pro Max',
        originalPrice: 30000000,
        discountPrice: 21000000,
        discountPercent: 30,
        stock: 100,
        sold: 45,
        image: '/placeholder.svg',
      },
      {
        productId: 'PROD003',
        productName: 'Samsung 55" TV',
        originalPrice: 15000000,
        discountPrice: 10500000,
        discountPercent: 30,
        stock: 20,
        sold: 8,
        image: '/placeholder.svg',
      },
    ],
    totalProducts: 3,
    totalRevenue: 1200000000,
    views: 45200,
    clicks: 12800,
    featured: true,
    createdDate: '2025-11-15',
  },
  {
    id: 'FLASH002',
    name: 'Flash Deal - Sản phẩm gia dụng',
    description: 'Giảm giá sâu cho các thiết bị gia dụng',
    status: 'active',
    startDate: '2025-11-28',
    endDate: '2025-11-29',
    startTime: '06:00',
    endTime: '18:00',
    discountType: 'percentage',
    discountValue: 40,
    products: [
      {
        productId: 'PROD004',
        productName: 'Máy giặt LG 8kg',
        originalPrice: 8000000,
        discountPrice: 4800000,
        discountPercent: 40,
        stock: 15,
        sold: 5,
        image: '/placeholder.svg',
      },
      {
        productId: 'PROD005',
        productName: 'Tủ lạnh Samsung 500L',
        originalPrice: 12000000,
        discountPrice: 7200000,
        discountPercent: 40,
        stock: 10,
        sold: 3,
        image: '/placeholder.svg',
      },
    ],
    totalProducts: 2,
    totalRevenue: 600000000,
    views: 28500,
    clicks: 7200,
    featured: true,
    createdDate: '2025-11-20',
  },
  {
    id: 'FLASH003',
    name: 'Upcoming: Cyber Monday',
    description: 'Sự kiện mua sắm trực tuyến lớn nhất năm',
    status: 'upcoming',
    startDate: '2025-12-01',
    endDate: '2025-12-02',
    startTime: '00:00',
    endTime: '23:59',
    discountType: 'percentage',
    discountValue: 50,
    products: [
      {
        productId: 'PROD006',
        productName: 'MacBook Pro 14"',
        originalPrice: 35000000,
        discountPrice: 17500000,
        discountPercent: 50,
        stock: 30,
        sold: 0,
        image: '/placeholder.svg',
      },
      {
        productId: 'PROD007',
        productName: 'iPad Air',
        originalPrice: 18000000,
        discountPrice: 9000000,
        discountPercent: 50,
        stock: 50,
        sold: 0,
        image: '/placeholder.svg',
      },
    ],
    totalProducts: 2,
    totalRevenue: 0,
    views: 0,
    clicks: 0,
    featured: true,
    createdDate: '2025-11-25',
  },
  {
    id: 'FLASH004',
    name: 'Clearance Sale - Camera & Photo',
    description: 'Thanh lý thiết bị chụp ảnh, video',
    status: 'ended',
    startDate: '2025-11-20',
    endDate: '2025-11-27',
    startTime: '00:00',
    endTime: '23:59',
    discountType: 'percentage',
    discountValue: 35,
    products: [
      {
        productId: 'PROD008',
        productName: 'Canon EOS R5',
        originalPrice: 40000000,
        discountPrice: 26000000,
        discountPercent: 35,
        stock: 0,
        sold: 8,
        image: '/placeholder.svg',
      },
    ],
    totalProducts: 1,
    totalRevenue: 208000000,
    views: 15600,
    clicks: 3200,
    featured: false,
    createdDate: '2025-11-01',
  },
];

// ============ INVENTORY DATA ============
export type WarehouseStatus = 'in-stock' | 'low-stock' | 'out-of-stock';

export interface WarehouseLocation {
  id: string;
  name: string;
  city: string;
  stock: number;
}

export interface InventoryItem {
  id: string;
  sku: string;
  productName: string;
  category: string;
  totalStock: number;
  warehouseLocations: WarehouseLocation[];
  status: WarehouseStatus;
  reorderLevel: number;
  lastRestockDate: string;
  restockQuantity: number;
  supplier: string;
  cost: number;
  lastCostUpdate: string;
}

export const adminInventory: InventoryItem[] = [
  {
    id: 'INV001',
    sku: 'SKU-LAPTOP-001',
    productName: 'Laptop Dell XPS 13',
    category: 'Máy tính xách tay',
    totalStock: 145,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 85,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 60,
      },
    ],
    status: 'in-stock',
    reorderLevel: 50,
    lastRestockDate: '2025-11-20',
    restockQuantity: 100,
    supplier: 'Dell Vietnam',
    cost: 15000000,
    lastCostUpdate: '2025-11-15',
  },
  {
    id: 'INV002',
    sku: 'SKU-PHONE-001',
    productName: 'iPhone 15 Pro Max',
    category: 'Điện thoại',
    totalStock: 48,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 30,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 18,
      },
    ],
    status: 'low-stock',
    reorderLevel: 100,
    lastRestockDate: '2025-11-22',
    restockQuantity: 150,
    supplier: 'Apple Vietnam',
    cost: 20000000,
    lastCostUpdate: '2025-11-18',
  },
  {
    id: 'INV003',
    sku: 'SKU-TV-001',
    productName: 'Samsung 55" TV',
    category: 'Tivi',
    totalStock: 0,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 0,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 0,
      },
    ],
    status: 'out-of-stock',
    reorderLevel: 30,
    lastRestockDate: '2025-11-10',
    restockQuantity: 50,
    supplier: 'Samsung Vietnam',
    cost: 9000000,
    lastCostUpdate: '2025-11-15',
  },
  {
    id: 'INV004',
    sku: 'SKU-WASH-001',
    productName: 'Máy giặt LG 8kg',
    category: 'Thiết bị gia dụng',
    totalStock: 34,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 20,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 14,
      },
    ],
    status: 'in-stock',
    reorderLevel: 40,
    lastRestockDate: '2025-11-18',
    restockQuantity: 80,
    supplier: 'LG Vietnam',
    cost: 4500000,
    lastCostUpdate: '2025-11-15',
  },
  {
    id: 'INV005',
    sku: 'SKU-FRIDGE-001',
    productName: 'Tủ lạnh Samsung 500L',
    category: 'Thiết bị gia dụng',
    totalStock: 25,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 18,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 7,
      },
    ],
    status: 'low-stock',
    reorderLevel: 60,
    lastRestockDate: '2025-11-15',
    restockQuantity: 100,
    supplier: 'Samsung Vietnam',
    cost: 7000000,
    lastCostUpdate: '2025-11-15',
  },
  {
    id: 'INV006',
    sku: 'SKU-CAMERA-001',
    productName: 'Canon EOS R5',
    category: 'Máy ảnh',
    totalStock: 8,
    warehouseLocations: [
      {
        id: 'WH001',
        name: 'Kho TP.HCM',
        city: 'TP. Hồ Chí Minh',
        stock: 5,
      },
      {
        id: 'WH002',
        name: 'Kho Hà Nội',
        city: 'Hà Nội',
        stock: 3,
      },
    ],
    status: 'low-stock',
    reorderLevel: 15,
    lastRestockDate: '2025-11-01',
    restockQuantity: 30,
    supplier: 'Canon Vietnam',
    cost: 25000000,
    lastCostUpdate: '2025-11-15',
  },
];

// ============ SETTINGS DATA ============
export interface StoreSettings {
  storeName: string;
  storeDescription: string;
  storePhone: string;
  storeEmail: string;
  storeAddress: string;
  storeCity: string;
  storeZipCode: string;
  storeCountry: string;
  logo: string;
  favicon: string;
  businessLicense: string;
  taxNumber: string;
}

export interface PaymentMethod {
  id: string;
  name: string;
  enabled: boolean;
  displayOrder: number;
  icon: string;
}

export interface ShippingMethod {
  id: string;
  name: string;
  description: string;
  costType: 'fixed' | 'percentage' | 'by-weight';
  baseCost: number;
  enabled: boolean;
  estimatedDays: number;
}

export interface EmailSettings {
  senderName: string;
  senderEmail: string;
  smtpServer: string;
  smtpPort: number;
  useSSL: boolean;
  username: string;
}

export const adminSettings: {
  store: StoreSettings;
  payments: PaymentMethod[];
  shipping: ShippingMethod[];
  email: EmailSettings;
} = {
  store: {
    storeName: 'ElectroShop',
    storeDescription: 'Cửa hàng điện tử uy tín hàng đầu Việt Nam',
    storePhone: '028 1234 5678',
    storeEmail: 'support@electroshop.vn',
    storeAddress: '123 Đường Nguyễn Huệ',
    storeCity: 'TP. Hồ Chí Minh',
    storeZipCode: '700000',
    storeCountry: 'Việt Nam',
    logo: '/placeholder.svg',
    favicon: '/placeholder.svg',
    businessLicense: '0123456789',
    taxNumber: '0123456789123',
  },
  payments: [
    {
      id: 'PAY001',
      name: 'Thanh toán khi nhận hàng',
      enabled: true,
      displayOrder: 1,
      icon: 'package',
    },
    {
      id: 'PAY002',
      name: 'Chuyển khoản ngân hàng',
      enabled: true,
      displayOrder: 2,
      icon: 'credit-card',
    },
    {
      id: 'PAY003',
      name: 'Ví điện tử',
      enabled: true,
      displayOrder: 3,
      icon: 'wallet',
    },
    {
      id: 'PAY004',
      name: 'Thẻ tín dụng',
      enabled: true,
      displayOrder: 4,
      icon: 'credit-card',
    },
  ],
  shipping: [
    {
      id: 'SHIP001',
      name: 'Giao hàng tiêu chuẩn',
      description: 'Giao trong 3-5 ngày làm việc',
      costType: 'fixed',
      baseCost: 30000,
      enabled: true,
      estimatedDays: 5,
    },
    {
      id: 'SHIP002',
      name: 'Giao hàng nhanh',
      description: 'Giao trong 1-2 ngày làm việc',
      costType: 'fixed',
      baseCost: 50000,
      enabled: true,
      estimatedDays: 2,
    },
    {
      id: 'SHIP003',
      name: 'Giao hàng siêu tốc',
      description: 'Giao cùng ngày',
      costType: 'fixed',
      baseCost: 100000,
      enabled: true,
      estimatedDays: 1,
    },
  ],
  email: {
    senderName: 'ElectroShop Support',
    senderEmail: 'noreply@electroshop.vn',
    smtpServer: 'smtp.electroshop.vn',
    smtpPort: 587,
    useSSL: true,
    username: 'support@electroshop.vn',
  },
};

// Admin Notifications
export type NotificationType = 'order' | 'payment' | 'inventory' | 'system' | 'user' | 'review';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

export interface AdminNotification {
  id: string;
  type: NotificationType;
  priority: NotificationPriority;
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  actionUrl?: string;
  actionLabel?: string;
  icon?: string;
}

export const adminNotifications: AdminNotification[] = [
  {
    id: 'NOT001',
    type: 'order',
    priority: 'urgent',
    title: 'Đơn hàng mới',
    message: 'Khách hàng Nguyễn Văn A đã đặt hàng #ORD20241129001',
    read: false,
    createdAt: new Date(Date.now() - 5 * 60000).toISOString(),
    actionUrl: '/admin/orders/ORD20241129001',
    actionLabel: 'Xem đơn hàng',
    icon: 'package',
  },
  {
    id: 'NOT002',
    type: 'payment',
    priority: 'high',
    title: 'Thanh toán chờ xác nhận',
    message: 'Đơn hàng #ORD20241129002 chờ xác nhận thanh toán',
    read: false,
    createdAt: new Date(Date.now() - 15 * 60000).toISOString(),
    actionUrl: '/admin/orders/ORD20241129002',
    actionLabel: 'Xác nhận thanh toán',
    icon: 'credit-card',
  },
  {
    id: 'NOT003',
    type: 'inventory',
    priority: 'high',
    title: 'Sản phẩm sắp hết hàng',
    message: 'Laptop Gaming ASUS ROG hỏng chỉ còn 5 chiếc',
    read: false,
    createdAt: new Date(Date.now() - 30 * 60000).toISOString(),
    actionUrl: '/admin/products',
    actionLabel: 'Xem kho hàng',
    icon: 'alert-circle',
  },
  {
    id: 'NOT004',
    type: 'order',
    priority: 'normal',
    title: 'Đơn hàng được thanh toán',
    message: 'Đơn hàng #ORD20241128999 đã được thanh toán thành công',
    read: true,
    createdAt: new Date(Date.now() - 2 * 3600000).toISOString(),
    actionUrl: '/admin/orders/ORD20241128999',
    actionLabel: 'Xem chi tiết',
    icon: 'check-circle',
  },
  {
    id: 'NOT005',
    type: 'review',
    priority: 'normal',
    title: 'Đánh giá sản phẩm mới',
    message: 'Khách hàng đã viết đánh giá 5 sao cho Laptop Gaming ASUS',
    read: true,
    createdAt: new Date(Date.now() - 4 * 3600000).toISOString(),
    actionUrl: '/admin/products',
    actionLabel: 'Xem đánh giá',
    icon: 'star',
  },
  {
    id: 'NOT006',
    type: 'system',
    priority: 'low',
    title: 'Bản sao lưu hệ thống hoàn tất',
    message: 'Bản sao lưu dữ liệu ngày 29/11/2024 đã hoàn tất thành công',
    read: true,
    createdAt: new Date(Date.now() - 6 * 3600000).toISOString(),
    actionLabel: 'Chi tiết',
    icon: 'database',
  },
  {
    id: 'NOT007',
    type: 'user',
    priority: 'normal',
    title: 'Người dùng mới đăng ký',
    message: 'Trần Thị B vừa tạo tài khoản mới',
    read: true,
    createdAt: new Date(Date.now() - 8 * 3600000).toISOString(),
    actionUrl: '/admin/customers',
    actionLabel: 'Xem khách hàng',
    icon: 'user-plus',
  },
  {
    id: 'NOT008',
    type: 'inventory',
    priority: 'low',
    title: 'Thống kê bán hàng hàng ngày',
    message: 'Báo cáo doanh thu hôm nay: 45,230,000 ₫',
    read: true,
    createdAt: new Date(Date.now() - 24 * 3600000).toISOString(),
    actionLabel: 'Xem báo cáo',
    icon: 'bar-chart',
  },
  {
    id: 'NOT009',
    type: 'order',
    priority: 'urgent',
    title: 'Đơn hàng bị hủy',
    message: 'Khách hàng Phạm Văn C đã hủy đơn hàng #ORD20241128998',
    read: true,
    createdAt: new Date(Date.now() - 12 * 3600000).toISOString(),
    actionUrl: '/admin/orders/ORD20241128998',
    actionLabel: 'Xem chi tiết',
    icon: 'x-circle',
  },
  {
    id: 'NOT010',
    type: 'system',
    priority: 'high',
    title: 'Cảnh báo bảo mật',
    message: 'Phát hiện 3 lần đăng nhập không thành công từ IP lạ',
    read: true,
    createdAt: new Date(Date.now() - 18 * 3600000).toISOString(),
    actionLabel: 'Xem chi tiết',
    icon: 'shield-alert',
  },
];
