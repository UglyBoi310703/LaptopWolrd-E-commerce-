// Mock data for Categories Management
import { SpecificationField } from '../types/specification';

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string;
  productCount: number;
  status: 'active' | 'inactive';
  createdAt: string;
  image?: string;
  parentId?: string;
  specificationTemplate?: SpecificationField[];
}

export const categories: Category[] = [
  {
    id: 'CAT001',
    name: 'Laptop',
    slug: 'laptop',
    description: 'Máy tính xách tay, laptop gaming, laptop văn phòng',
    productCount: 145,
    status: 'active',
    createdAt: '2024-01-15',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT002',
    name: 'Smartphone',
    slug: 'smartphone',
    description: 'Điện thoại di động thông minh các hãng',
    productCount: 234,
    status: 'active',
    createdAt: '2024-01-15',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT003',
    name: 'Audio',
    slug: 'audio',
    description: 'Tai nghe, loa, thiết bị âm thanh',
    productCount: 89,
    status: 'active',
    createdAt: '2024-02-10',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT004',
    name: 'Gaming',
    slug: 'gaming',
    description: 'Phụ kiện gaming: chuột, bàn phím, tai nghe',
    productCount: 67,
    status: 'active',
    createdAt: '2024-02-20',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT005',
    name: 'Camera',
    slug: 'camera',
    description: 'Máy ảnh, máy quay, phụ kiện nhiếp ảnh',
    productCount: 45,
    status: 'active',
    createdAt: '2024-03-05',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT006',
    name: 'Smartwatch',
    slug: 'smartwatch',
    description: 'Đồng hồ thông minh, vòng đeo tay thể thao',
    productCount: 78,
    status: 'active',
    createdAt: '2024-03-12',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT007',
    name: 'Tablet',
    slug: 'tablet',
    description: 'Máy tính bảng iPad, Samsung, Xiaomi',
    productCount: 56,
    status: 'inactive',
    createdAt: '2024-04-01',
    image: '/placeholder.svg',
  },
  {
    id: 'CAT008',
    name: 'Phụ kiện',
    slug: 'phu-kien',
    description: 'Phụ kiện điện thoại, laptop, máy tính',
    productCount: 312,
    status: 'active',
    createdAt: '2024-04-15',
    image: '/placeholder.svg',
  },
];

export const categoryStatusOptions = [
  { value: 'all', label: 'Tất cả' },
  { value: 'active', label: 'Đang hoạt động' },
  { value: 'inactive', label: 'Tạm ngưng' },
];
