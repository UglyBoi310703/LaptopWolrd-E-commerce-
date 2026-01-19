// src/services/statisticsService.ts

import { apiClient } from "./apiClient";

export interface TotalStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  pendingOrders: number;
}

export interface FilteredStats {
  revenue: number;
  orders: number;
}

export interface RevenueData {
  month: string; // Format: "T1", "T2", ..., "T12"
  revenue: number;
  orders: number;
}

export interface CategoryData {
  name: string;
  value: number;
  color: string;
}

export interface RecentOrder {
  id: string;
  customerName: string;
  total: number;
  status: string;
  createdAt: string;
}

export interface LowStockProduct {
  id: string;
  name: string;
  category: string;
  stock: number;
  minStock: number;
  price: number;
  sold: number;
  imageUrl: string;
}

export interface BestSellingProduct {
  id: string;
  name: string;
  quantitySold: number;
  price: number;
  category: string;
  imageUrl: string;
}

export interface DashboardResponse {
  totalStats: TotalStats;
  filteredStats: FilteredStats | null;
  revenueData: RevenueData[];
  categoryData: CategoryData[];
  recentOrders: RecentOrder[];
  lowStockProducts: LowStockProduct[];
  bestSellingProduct: BestSellingProduct | null;
}

export interface ApiDashboardResponse {
  success: boolean;
  data: DashboardResponse;
}

export interface DashboardQueryParams {
  year?: number;
  fromDate?: string; // YYYY-MM-DD
  toDate?: string; // YYYY-MM-DD
}

export const statisticsService = {
  /**
   * Get dashboard statistics
   * @param params Query parameters: year (optional), fromDate (optional), toDate (optional)
   * @returns Dashboard response with all statistics
   */
  async getDashboard(params?: DashboardQueryParams): Promise<DashboardResponse> {
    const response = await apiClient.get<ApiDashboardResponse>("/statistics/dashboard", params);
    return response.data;
  },
};
