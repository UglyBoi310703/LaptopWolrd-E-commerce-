// src/statistics/statistics.service.ts
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Order } from '../orders/entities/order.entity';
import { User } from '../users/entities/user.entity';
import { Product } from '../products/entities/product.entity';
import { Category } from '../categories/entities/category.entity';
import { 
  DashboardResponseDto, 
  DashboardStatsDto,
  RevenueDataDto,
  CategoryDataDto,
  RecentOrderDto,
  LowStockProductDto
} from './dto/statistics-filter.dto';
import { OrderStatus } from '../common/enums/order-status.enum';
import { PaymentStatus } from '../common/enums/payment-status.enum';
import { UserRole } from '../common/enums/user-role.enum';
import { Invoice, InvoiceStatus } from '../invoices/entities/invoice.entity';

@Injectable()
export class StatisticsService {
  constructor(
    @InjectRepository(Order)
    private orderRepository: Repository<Order>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(Product)
    private productRepository: Repository<Product>,
    @InjectRepository(Category)
    private categoryRepository: Repository<Category>,
    @InjectRepository(Invoice)
    private invoiceRepository: Repository<Invoice>,
  ) {}

  async getDashboardStats(): Promise<DashboardResponseDto> {
    const [
      stats,
      revenueData,
      categoryData,
      recentOrders,
      lowStockProducts
    ] = await Promise.all([
      this.getStats(),
      this.getRevenueData(),
      this.getCategoryData(),
      this.getRecentOrders(),
      this.getLowStockProducts()
    ]);

    return {
      stats,
      revenueData,
      categoryData,
      recentOrders,
      lowStockProducts
    };
  }

  private async getStats(): Promise<DashboardStatsDto> {
    const now = new Date();
    const firstDayThisMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const firstDayLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const lastDayLastMonth = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);

    // Total revenue (all time) - tính từ Invoice PAID
    const totalRevenueResult = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .select('SUM(invoice.final_amount)', 'total')
      .where('invoice.status = :status', { status: InvoiceStatus.PAID })
      .getRawOne();
    const totalRevenue = parseFloat(totalRevenueResult?.total || 0);

    // Revenue this month - tính từ Invoice PAID
    const thisMonthRevenueResult = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .select('SUM(invoice.final_amount)', 'total')
      .where('invoice.invoice_date >= :start', { start: firstDayThisMonth })
      .andWhere('invoice.status = :status', { status: InvoiceStatus.PAID })
      .getRawOne();
    const thisMonthRevenue = parseFloat(thisMonthRevenueResult?.total || 0);

    // Revenue last month - tính từ Invoice PAID
    const lastMonthRevenueResult = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .select('SUM(invoice.final_amount)', 'total')
      .where('invoice.invoice_date BETWEEN :start AND :end', { 
        start: firstDayLastMonth, 
        end: lastDayLastMonth 
      })
      .andWhere('invoice.status = :status', { status: InvoiceStatus.PAID })
      .getRawOne();
    const lastMonthRevenue = parseFloat(lastMonthRevenueResult?.total || 0);

    // Calculate revenue growth
    const revenueGrowth = lastMonthRevenue > 0 
      ? ((thisMonthRevenue - lastMonthRevenue) / lastMonthRevenue) * 100 
      : 0;

    // Total orders
    const totalOrders = await this.orderRepository.count({
      where: { status: OrderStatus.COMPLETED }
    });

    // Orders this month
    const thisMonthOrders = await this.orderRepository
      .createQueryBuilder('order')
      .where('order.created_at >= :start', { start: firstDayThisMonth })
      .andWhere('order.status = :status', { status: OrderStatus.COMPLETED })
      .getCount();

    // Orders last month
    const lastMonthOrders = await this.orderRepository
      .createQueryBuilder('order')
      .where('order.created_at BETWEEN :start AND :end', { 
        start: firstDayLastMonth, 
        end: lastDayLastMonth 
      })
      .andWhere('order.status = :status', { status: OrderStatus.COMPLETED })
      .getCount();

    const ordersGrowth = lastMonthOrders > 0
      ? ((thisMonthOrders - lastMonthOrders) / lastMonthOrders) * 100
      : 0;

    // Total customers
    const totalCustomers = await this.userRepository.count({
      where: { role: UserRole.USER }
    });

    // Customers this month
    const thisMonthCustomers = await this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.USER })
      .andWhere('user.created_at >= :start', { start: firstDayThisMonth })
      .getCount();

    // Customers last month
    const lastMonthCustomers = await this.userRepository
      .createQueryBuilder('user')
      .where('user.role = :role', { role: UserRole.USER })
      .andWhere('user.created_at BETWEEN :start AND :end', { 
        start: firstDayLastMonth, 
        end: lastDayLastMonth 
      })
      .getCount();

    const customersGrowth = lastMonthCustomers > 0
      ? ((thisMonthCustomers - lastMonthCustomers) / lastMonthCustomers) * 100
      : 0;

    // Pending orders
    const pendingOrders = await this.orderRepository.count({
      where: { status: OrderStatus.PENDING }
    });

    return {
      totalRevenue,
      revenueGrowth: Math.round(revenueGrowth * 10) / 10,
      totalOrders,
      ordersGrowth: Math.round(ordersGrowth * 10) / 10,
      totalCustomers,
      customersGrowth: Math.round(customersGrowth * 10) / 10,
      pendingOrders
    };
  }

  private async getRevenueData(): Promise<RevenueDataDto[]> {
    const now = new Date();
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    // Doanh thu tính từ Invoice PAID
    const revenueData = await this.invoiceRepository
      .createQueryBuilder('invoice')
      .select([
        'YEAR(invoice.invoice_date) as year',
        'MONTH(invoice.invoice_date) as month',
        'SUM(invoice.final_amount) as revenue',
        'COUNT(invoice.invoice_id) as orders'
      ])
      .where('invoice.invoice_date >= :start', { start: sixMonthsAgo })
      .andWhere('invoice.status = :status', { status: InvoiceStatus.PAID })
      .groupBy('YEAR(invoice.invoice_date), MONTH(invoice.invoice_date)')
      .orderBy('year, month', 'ASC')
      .getRawMany();

    const monthNames = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9', 'T10', 'T11', 'T12'];
    
    return revenueData.map(item => ({
      month: monthNames[item.month - 1],
      revenue: parseFloat(item.revenue || 0),
      orders: parseInt(item.orders || 0)
    }));
  }

  private async getCategoryData(): Promise<CategoryDataDto[]> {
    const categoryStats = await this.orderRepository
      .createQueryBuilder('order')
      .innerJoin('order.items', 'orderItem')
      .innerJoin('orderItem.product', 'product')
      .innerJoin('product.category', 'category')
      .select([
        'category.name as name',
        'COUNT(DISTINCT order.order_id) as value'
      ])
      .where('order.status = :completedStatus', { completedStatus: OrderStatus.COMPLETED })
      .andWhere(
        '(SELECT p.status FROM payments p WHERE p.order_id = order.order_id ORDER BY p.created_at DESC LIMIT 1) = :paymentStatus',
        { paymentStatus: PaymentStatus.SUCCESS },
      )
      .groupBy('category.category_id, category.name')
      .orderBy('value', 'DESC')
      .limit(5)
      .getRawMany();

    const colors = [
      'hsl(var(--accent))',
      'hsl(var(--success))',
      'hsl(38, 92%, 50%)',
      'hsl(var(--destructive))',
      'hsl(var(--muted))'
    ];

    return categoryStats.map((item, index) => ({
      name: item.name,
      value: parseInt(item.value),
      color: colors[index % colors.length]
    }));
  }

  private async getRecentOrders(): Promise<RecentOrderDto[]> {
    const orders = await this.orderRepository.find({
      relations: ['user'],
      order: { created_at: 'DESC' },
      take: 10
    });

    return orders.map(order => ({
      id: order.order_id.toString(),
      customerName: order.user?.full_name || order.user?.email || 'N/A',
      total: parseFloat(order.total_amount.toString()),
      status: order.status,
      createdAt: order.created_at
    }));
  }

  private async getLowStockProducts(): Promise<LowStockProductDto[]> {
    const products = await this.productRepository
      .createQueryBuilder('product')
      .leftJoinAndSelect('product.images', 'image')
      .leftJoinAndSelect('product.category', 'category')
      .where('product.stock_quantity < :threshold', { threshold: 10 })
      .andWhere('product.is_active = :isActive', { isActive: true })
      .orderBy('product.stock_quantity', 'ASC')
      .take(10)
      .getMany();

    return products.map(product => {
      const totalStock = product.stock_quantity || 0;
      const primaryImage = product.images?.find(img => img.is_primary) || product.images?.[0];
      return {
        id: product.product_id.toString(),
        name: product.product_name,
        price: Number(product.selling_price),
        category: product.category?.name || '',
        sold: product.sold_count ?? 0,
        stock: totalStock,
        minStock: 10,
        imageUrl: primaryImage?.image_url || ''
      };
    });
  }
}