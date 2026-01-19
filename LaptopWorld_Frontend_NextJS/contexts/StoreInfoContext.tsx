"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { settingsService, StoreInfo } from "@/services/settingsService";

export interface StoreInfoContextType {
  storeInfo: StoreInfo | null;
  loading: boolean;
  error: string | null;
  refreshStoreInfo: () => Promise<void>;
}

export const StoreInfoContext = createContext<StoreInfoContextType | undefined>(undefined);

export const StoreInfoProvider = ({ children }: { children: ReactNode }) => {
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStoreInfo = async () => {
    try {
      setLoading(true);
      setError(null);
      const info = await settingsService.getStoreInfo();
      setStoreInfo(info);
    } catch (err: any) {
      console.error("Failed to fetch store info:", err);
      setError(err.message || "Failed to fetch store info");
      // Set default values if API fails
      setStoreInfo({
        name: "ElectroShop",
        logo_desktop_tablet_url: undefined,
        logo_mobile_url: undefined,
        favicon_url: undefined,
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStoreInfo();
  }, []);

  return (
    <StoreInfoContext.Provider
      value={{
        storeInfo,
        loading,
        error,
        refreshStoreInfo: fetchStoreInfo,
      }}
    >
      {children}
    </StoreInfoContext.Provider>
  );
};

export const useStoreInfo = () => {
  const context = useContext(StoreInfoContext);
  if (context === undefined) {
    throw new Error("useStoreInfo must be used within a StoreInfoProvider");
  }
  return context;
};




































