// src/statistics/dto/dashboard-stats.dto.ts
import { ApiProperty } from '@nestjs/swagger';

export class DashboardStatsDto {
  @ApiProperty({ description: 'Tổng doanh thu tất cả thời gian (VNĐ)', example: 125000000 })
  totalRevenue: number;

  @ApiProperty({ description: 'Tỷ lệ tăng trưởng doanh thu tháng này so với tháng trước (%)', example: 15.5 })
  revenueGrowth: number;

  @ApiProperty({ description: 'Tổng số đơn hàng đã hoàn thành', example: 1250 })
  totalOrders: number;

  @ApiProperty({ description: 'Tỷ lệ tăng trưởng đơn hàng tháng này so với tháng trước (%)', example: 8.2 })
  ordersGrowth: number;

  @ApiProperty({ description: 'Tổng số khách hàng (role = USER)', example: 850 })
  totalCustomers: number;

  @ApiProperty({ description: 'Tỷ lệ tăng trưởng khách hàng mới tháng này so với tháng trước (%)', example: 12.3 })
  customersGrowth: number;

  @ApiProperty({ description: 'Số đơn hàng đang chờ xử lý (status = PENDING)', example: 15 })
  pendingOrders: number;
}

export class RevenueDataDto {
  @ApiProperty({ description: 'Tên tháng (T1-T12)', example: 'T12' })
  month: string;

  @ApiProperty({ description: 'Doanh thu trong tháng (VNĐ)', example: 30000000 })
  revenue: number;

  @ApiProperty({ description: 'Số đơn hàng trong tháng', example: 250 })
  orders: number;
}

export class CategoryDataDto {
  @ApiProperty({ description: 'Tên danh mục', example: 'Laptop' })
  name: string;

  @ApiProperty({ description: 'Số lượng đơn hàng có sản phẩm thuộc danh mục này', example: 450 })
  value: number;

  @ApiProperty({ description: 'Màu sắc để hiển thị trên biểu đồ (HSL format)', example: 'hsl(var(--accent))' })
  color: string;
}

export class RecentOrderDto {
  @ApiProperty({ description: 'ID đơn hàng', example: '123' })
  id: string;

  @ApiProperty({ description: 'Tên khách hàng (hoặc email nếu không có tên)', example: 'Nguyễn Văn A' })
  customerName: string;

  @ApiProperty({ description: 'Tổng tiền đơn hàng (VNĐ)', example: 15000000 })
  total: number;

  @ApiProperty({ 
    description: 'Trạng thái đơn hàng', 
    example: 'COMPLETED',
    enum: ['PENDING', 'PROCESSING', 'SHIPPING', 'COMPLETED', 'CANCELLED']
  })
  status: string;

  @ApiProperty({ description: 'Thời gian tạo đơn hàng (ISO 8601)', example: '2025-12-12T10:30:00.000Z' })
  createdAt: Date;
}

export class LowStockProductDto {
  @ApiProperty({ description: 'ID sản phẩm', example: '45' })
  id: string;

  @ApiProperty({ description: 'Tên sản phẩm', example: 'Laptop Dell XPS 15' })
  name: string;

  @ApiProperty({ description: 'Giá bán hiện tại của sản phẩm', example: 25990000 })
  price: number;

  @ApiProperty({ description: 'Tên danh mục sản phẩm', example: 'Laptop' })
  category: string;

  @ApiProperty({ description: 'Số lượng đã bán', example: 120 })
  sold: number;

  @ApiProperty({ description: 'Số lượng tồn kho hiện tại', example: 3 })
  stock: number;

  @ApiProperty({ description: 'Ngưỡng tồn kho tối thiểu (mặc định: 10)', example: 10 })
  minStock: number;

  @ApiProperty({ description: 'URL ảnh sản phẩm (ưu tiên ảnh primary)', example: 'https://example.com/images/laptop-dell-xps.jpg' })
  imageUrl: string;
}

export class DashboardResponseDto {
  @ApiProperty({ description: 'Tổng quan thống kê', type: DashboardStatsDto })
  stats: DashboardStatsDto;

  @ApiProperty({ description: 'Dữ liệu doanh thu theo tháng (6 tháng gần nhất)', type: [RevenueDataDto] })
  revenueData: RevenueDataDto[];

  @ApiProperty({ description: 'Thống kê theo danh mục (top 5)', type: [CategoryDataDto] })
  categoryData: CategoryDataDto[];

  @ApiProperty({ description: 'Đơn hàng gần đây (10 đơn hàng mới nhất)', type: [RecentOrderDto] })
  recentOrders: RecentOrderDto[];

  @ApiProperty({ description: 'Sản phẩm sắp hết hàng (stock < 10)', type: [LowStockProductDto] })
  lowStockProducts: LowStockProductDto[];
}