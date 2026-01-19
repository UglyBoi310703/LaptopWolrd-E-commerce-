'use client';

import { useState, useEffect } from 'react';
import { useRequireRole } from '@/hooks/useAuth';
import { AdminLayout } from "@/components/admin/AdminLayout";
import { DashboardCard } from "@/components/admin/DashboardCard";
import { RecentOrdersTable } from "@/components/admin/RecentOrdersTable";
import { LowStockTable } from "@/components/admin/LowStockTable";
import { statisticsService } from "@/services/statisticsService";
import { DollarSign, ShoppingCart, Users, Clock, Loader2, AlertCircle, Calendar } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";

type DateFilter = 'today' | 'week' | 'month' | 'custom';

const Dashboard = () => {
  // Protect admin route
  const authorized = useRequireRole("ADMIN");

  // Date filter state
  const [dateFilter, setDateFilter] = useState<DateFilter>('month');
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');
  const [tempStartDate, setTempStartDate] = useState('');
  const [tempEndDate, setTempEndDate] = useState('');
  const [showCustomPicker, setShowCustomPicker] = useState(false);

  // Year selection for chart
  const [selectedYear, setSelectedYear] = useState(new Date().getFullYear());

  // Dashboard data state
  const [dashboardData, setDashboardData] = useState({
    totalStats: {
      totalRevenue: 0,
      totalOrders: 0,
      totalCustomers: 0,
      pendingOrders: 0,
    },
    filteredStats: null as { revenue: number; orders: number } | null,
    revenueData: [] as Array<{ month: string; revenue: number; orders: number }>,
    categoryData: [] as Array<{ name: string; value: number; color: string }>,
    recentOrders: [] as Array<{
      id: string;
      customerName: string;
      total: number;
      status: string;
      createdAt: string;
    }>,
    lowStockProducts: [] as Array<{
      id: string;
      name: string;
      category: string;
      stock: number;
      minStock: number;
      price: number;
      sold: number;
      imageUrl: string;
    }>,
    bestSellingProduct: null as {
      id: string;
      name: string;
      quantitySold: number;
      price: number;
      category: string;
      imageUrl: string;
    } | null,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch dashboard data
  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!authorized) return;

      try {
        setLoading(true);
        setError(null);

        const now = new Date();
        let startDate: Date | undefined;
        let endDate: Date | undefined;

        // Calculate date range based on filter
        switch (dateFilter) {
          case 'today':
            startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            endDate = now;
            break;
          case 'week':
            startDate = new Date(now);
            startDate.setDate(now.getDate() - now.getDay());
            startDate.setHours(0, 0, 0, 0);
            endDate = now;
            break;
          case 'month':
            startDate = new Date(now.getFullYear(), now.getMonth(), 1);
            endDate = now;
            break;
          case 'custom':
            if (customStartDate && customEndDate) {
              startDate = new Date(customStartDate);
              endDate = new Date(customEndDate);
            }
            break;
          default:
            // No filter
            break;
        }

        // Build query params
        const queryParams: { year?: number; fromDate?: string; toDate?: string } = {
          year: selectedYear,
        };

        // Only include date filter if both dates are provided
        if (startDate && endDate) {
          queryParams.fromDate = startDate.toISOString().split('T')[0];
          queryParams.toDate = endDate.toISOString().split('T')[0];
        }

        const data = await statisticsService.getDashboard(queryParams);
        setDashboardData(data);
      } catch (err: any) {
        console.error('Error fetching dashboard data:', err);
        setError(err.message || 'Không thể tải dữ liệu dashboard');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, [authorized, selectedYear, dateFilter, customStartDate, customEndDate]);

  // Generate available years (last 5 years + current year)
  const getAvailableYears = () => {
    const currentYear = new Date().getFullYear();
    const years = [];
    for (let i = 0; i < 6; i++) {
      years.push(currentYear - i);
    }
    return years;
  };

  const handleApplyCustomDate = () => {
    if (tempStartDate && tempEndDate) {
      if (new Date(tempStartDate) > new Date(tempEndDate)) {
        alert('Ngày bắt đầu phải nhỏ hơn hoặc bằng ngày kết thúc');
        return;
      }
      setCustomStartDate(tempStartDate);
      setCustomEndDate(tempEndDate);
      setDateFilter('custom');
      setShowCustomPicker(false);
    }
  };

  // Initialize temp dates when opening custom picker
  useEffect(() => {
    if (showCustomPicker) {
      if (dateFilter === 'custom' && customStartDate && customEndDate) {
        setTempStartDate(customStartDate);
        setTempEndDate(customEndDate);
      } else {
        // Initialize with current month
        const now = new Date();
        const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
        setTempStartDate(startOfMonth.toISOString().split('T')[0]);
        setTempEndDate(now.toISOString().split('T')[0]);
      }
    }
  }, [showCustomPicker]);

  const getFilterLabel = () => {
    switch (dateFilter) {
      case 'today':
        return 'Hôm nay';
      case 'week':
        return 'Tuần này';
      case 'month':
        return 'Tháng này';
      case 'custom':
        if (customStartDate && customEndDate) {
          return `${new Date(customStartDate).toLocaleDateString('vi-VN')} - ${new Date(customEndDate).toLocaleDateString('vi-VN')}`;
        }
        return 'Tùy chọn';
      default:
        return 'Tháng này';
    }
  };

  if (!authorized) return null;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(amount);
  };

  const formatPrice = (amount: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  if (loading) {
    return (
      <AdminLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="flex flex-col items-center gap-4">
            <Loader2 className="w-8 h-8 animate-spin text-accent" />
            <p className="text-muted-foreground">Đang tải dữ liệu...</p>
          </div>
        </div>
      </AdminLayout>
    );
  }

  if (error) {
    return (
      <AdminLayout>
        <div className="space-y-6">
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Lỗi</AlertTitle>
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        </div>
      </AdminLayout>
    );
  }

  return (
    <AdminLayout>
      <div className="space-y-6">
      
        {/* All-Time Stats Cards (Fixed - Not affected by filter) */}
        <div>
          <h2 className="text-xl font-semibold mb-4">Thống kê tổng </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
            <DashboardCard
              title="Tổng doanh thu"
              value={formatCurrency(dashboardData.totalStats.totalRevenue)}
              icon={DollarSign}
              iconBgColor="bg-[hsl(var(--success))]/10"
            />
            <DashboardCard
              title="Tổng đơn hàng"
              value={dashboardData.totalStats.totalOrders.toString()}
              icon={ShoppingCart}
              iconBgColor="bg-accent/10"
            />
            <DashboardCard
              title="Khách hàng"
              value={dashboardData.totalStats.totalCustomers.toString()}
              icon={Users}
              iconBgColor="bg-[hsl(38_92%_50%)]/10"
            />
            <DashboardCard
              title="Chờ xử lý"
              value={dashboardData.totalStats.pendingOrders.toString()}
              icon={Clock}
              subtitle="Đơn hàng cần xử lý"
              iconBgColor="bg-destructive/10"
            />
          </div>
        </div>
       
     
      

        {/* Charts Row - Yearly Revenue and Orders (12 months of selected year) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-6">
          {/* Revenue Chart by Year */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-lg md:text-xl">Doanh thu theo tháng</CardTitle>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Chọn năm" />
                </SelectTrigger>
                <SelectContent>
                  {getAvailableYears().map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="p-2 md:p-6 md:pt-0">
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={dashboardData.revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                    tickFormatter={(value) => formatCurrency(value)}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                    formatter={(value: number) => formatCurrency(value)}
                  />
                  <Legend />
                  <Line
                    type="monotone"
                    dataKey="revenue"
                    name="Doanh thu"
                    stroke="hsl(var(--accent))"
                    strokeWidth={2}
                    dot={{ fill: "hsl(var(--accent))" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          {/* Orders Chart by Year */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-lg md:text-xl">Đơn hàng theo tháng</CardTitle>
              <Select value={selectedYear.toString()} onValueChange={(value) => setSelectedYear(parseInt(value))}>
                <SelectTrigger className="w-[120px]">
                  <SelectValue placeholder="Chọn năm" />
                </SelectTrigger>
                <SelectContent>
                  {getAvailableYears().map((year) => (
                    <SelectItem key={year} value={year.toString()}>
                      {year}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </CardHeader>
            <CardContent className="p-2 md:p-6 md:pt-0">
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={dashboardData.revenueData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis
                    dataKey="month"
                    stroke="hsl(var(--muted-foreground))"
                    fontSize={12}
                  />
                  <YAxis stroke="hsl(var(--muted-foreground))" fontSize={12} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                    }}
                  />
                  <Legend />
                  <Bar
                    dataKey="orders"
                    name="Đơn hàng"
                    fill="hsl(var(--accent))"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>

        {/* Category Distribution - All-time (Total) */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg md:text-xl">Phân bổ đơn hàng theo danh mục (Tổng tất cả)</CardTitle>
          </CardHeader>
          <CardContent className="p-2 md:p-6 md:pt-0">
            <ResponsiveContainer width="100%" height={300}>
              <PieChart>
                <Pie
                  data={dashboardData.categoryData}
                  cx="50%"
                  cy="50%"
                  labelLine={false}
                  label={({ name, percent }) =>
                    `${name}: ${(percent * 100).toFixed(0)}%`
                  }
                  outerRadius={100}
                  fill="#8884d8"
                  dataKey="value"
                >
                  {dashboardData.categoryData.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "8px",
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
  {/* Filtered Stats (Affected by date filter) */}
  {dashboardData.filteredStats && (
          <Card>
            <CardHeader>
              <CardTitle className="text-lg md:text-xl">
               <div>
               Thống kê theo khoảng thời gian:
               </div>
              {/* Date Filter */}
               <div className="flex flex-wrap items-center gap-2 mt-2">
          <Button
            variant={dateFilter === 'today' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateFilter('today')}
            className="text-sm"
          >
            Hôm nay
          </Button>
          <Button
            variant={dateFilter === 'week' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateFilter('week')}
            className="text-sm"
          >
            Tuần này
          </Button>
          <Button
            variant={dateFilter === 'month' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setDateFilter('month')}
            className="text-sm"
          >
            Tháng này
          </Button>
          
          <Popover open={showCustomPicker} onOpenChange={setShowCustomPicker}>
            <PopoverTrigger asChild>
              <Button
                variant={dateFilter === 'custom' ? 'default' : 'outline'}
                size="sm"
                className="text-sm"
              >
                <Calendar className="w-4 h-4 mr-2" />
                {dateFilter === 'custom' && customStartDate && customEndDate
                  ? `${new Date(customStartDate).toLocaleDateString('vi-VN')} - ${new Date(customEndDate).toLocaleDateString('vi-VN')}`
                  : 'Tùy chọn'
                }
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-80" align="start">
              <div className="space-y-4">
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Chọn khoảng thời gian</h4>
                </div>
                <div className="space-y-3">
                  <div className="space-y-2">
                    <Label htmlFor="start-date" className="text-sm">Từ ngày</Label>
                    <Input
                      id="start-date"
                      type="date"
                      value={tempStartDate}
                      onChange={(e) => setTempStartDate(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="end-date" className="text-sm">Đến ngày</Label>
                    <Input
                      id="end-date"
                      type="date"
                      value={tempEndDate}
                      onChange={(e) => setTempEndDate(e.target.value)}
                      className="text-sm"
                    />
                  </div>
                </div>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={handleApplyCustomDate}
                    disabled={!tempStartDate || !tempEndDate}
                    className="flex-1"
                  >
                    Áp dụng
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      setShowCustomPicker(false);
                      setTempStartDate('');
                      setTempEndDate('');
                    }}
                    className="flex-1"
                  >
                    Hủy
                  </Button>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          <div className="ml-auto text-sm text-muted-foreground">
            Đang hiển thị: <span className="font-medium text-foreground">{getFilterLabel()}</span>
          </div>
        </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 md:gap-6">
                <div className="flex items-center gap-4 p-4 rounded-lg border bg-card">
                  <div className="p-3 rounded-lg bg-[hsl(var(--success))]/10">
                    <DollarSign className="h-6 w-6 text-[hsl(var(--success))]" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Doanh thu</p>
                    <p className="text-2xl font-semibold">{formatCurrency(dashboardData.filteredStats.revenue)}</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 rounded-lg border bg-card">
                  <div className="p-3 rounded-lg bg-accent/10">
                    <ShoppingCart className="h-6 w-6 text-accent" />
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Số đơn hàng</p>
                    <p className="text-2xl font-semibold">{dashboardData.filteredStats.orders}</p>
                  </div>
                </div>
              </div>
              {/* Best Selling Product */}
              {dashboardData.bestSellingProduct && (
                <div className="mt-4 p-4 rounded-lg border bg-card">
                  <h4 className="font-semibold mb-2">Sản phẩm bán chạy nhất</h4>
                  <div className="flex items-center gap-4">
                    <img
                      src={dashboardData.bestSellingProduct.imageUrl || '/placeholder.svg'}
                      alt={dashboardData.bestSellingProduct.name}
                      className="w-16 h-16 object-cover rounded-md"
                    />
                    <div className="flex-1">
                      <p className="font-medium">{dashboardData.bestSellingProduct.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {dashboardData.bestSellingProduct.category} - Đã bán: {dashboardData.bestSellingProduct.quantitySold}
                      </p>
                      <p className="text-sm font-semibold mt-1">{formatPrice(dashboardData.bestSellingProduct.price)}</p>
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}
        {/* Recent Orders Table */}
        <RecentOrdersTable />

        {/* Low Stock Products */}
        <LowStockTable 
          products={dashboardData.lowStockProducts.map((product) => ({
            id: product.id,
            name: product.name,
            image: product.imageUrl || '/placeholder.svg',
            category: product.category,
            stock: product.stock,
            price: product.price,
            sold: product.sold,
          }))} 
        />
      </div>
    </AdminLayout>
  );
};

export default Dashboard;