"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { toast } from "sonner";
import { wishlistService } from "@/services/wishlistService";
import { useAuth } from "./AuthContext";

interface WishlistContextType {
  wishlistIds: number[];
  wishlistCount: number;
  loading: boolean;
  toggleWishlist: (productId: number, productName?: string) => Promise<void>;
  isInWishlist: (productId: number) => boolean;
  refreshWishlist: () => Promise<void>;
}

const WishlistContext = createContext<WishlistContextType | undefined>(undefined);

export const WishlistProvider = ({ children }: { children: ReactNode }) => {
  const [wishlistIds, setWishlistIds] = useState<number[]>([]);
  const [loading, setLoading] = useState(false);
  const { isLoggedIn } = useAuth();

  const fetchWishlist = async () => {
    if (!isLoggedIn) {
      setWishlistIds([]);
      return;
    }

    try {
      setLoading(true);
      const wishlist = await wishlistService.getWishlist();
      console.log(wishlist.data);
      const productIds = wishlist.data.map((item) => item.product.product_id);
      setWishlistIds(productIds);
    } catch (error: any) {
      console.error("Error fetching wishlist:", error);
      // If error, keep current state or set to empty
      if (error?.statusCode === 401) {
        setWishlistIds([]);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWishlist();
  }, [isLoggedIn]);

  const toggleWishlist = async (productId: number, productName?: string) => {
    if (!isLoggedIn) {
      toast.error("Vui lòng đăng nhập để sử dụng tính năng này");
      return;
    }

    try {
      const isInList = wishlistIds.includes(productId);
      
      if (isInList) {
        await wishlistService.removeFromWishlist(productId);
        setWishlistIds((prev) => prev.filter((id) => id !== productId));
        toast.success("Đã bỏ yêu thích sản phẩm", {
          description: productName,
        });
      } else {
        await wishlistService.addToWishlist(productId);
        setWishlistIds((prev) => [...prev, productId]);
        toast.success("Đã thêm vào yêu thích", {
          description: productName,
        });
      }
    } catch (error: any) {
      console.error("Error toggling wishlist:", error);
      toast.error("Có lỗi xảy ra", {
        description: error?.message || "Không thể cập nhật danh sách yêu thích",
      });
    }
  };

  const isInWishlist = (productId: number) => {
    return wishlistIds.includes(productId);
  };

  return (
    <WishlistContext.Provider
      value={{
        wishlistIds,
        wishlistCount: wishlistIds.length,
        loading,
        toggleWishlist,
        isInWishlist,
        refreshWishlist: fetchWishlist,
      }}
    >
      {children}
    </WishlistContext.Provider>
  );
};

export const useWishlist = () => {
  const context = useContext(WishlistContext);
  if (!context) {
    throw new Error("useWishlist must be used within WishlistProvider");
  }
  return context;
};

