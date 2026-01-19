import { ReactNode, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { User, Package, MapPin, Lock, Menu, X, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

interface AccountLayoutProps {
  children: ReactNode;
}

const menuItems = [
  { icon: User, label: "Hồ sơ cá nhân", path: "/account/profile" },
  { icon: Package, label: "Đơn hàng", path: "/account/orders" },
  { icon: Star, label: "Đánh giá của tôi", path: "/account/reviews" },
  { icon: MapPin, label: "Địa chỉ giao hàng", path: "/account/addresses" },
  { icon: Lock, label: "Đổi mật khẩu", path: "/account/change-password" },
];

const AccountLayout = ({ children }: AccountLayoutProps) => {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const renderMenuItems = () => (
    menuItems.map((item) => {
      const Icon = item.icon;
      const isActive = pathname === item.path;

      return (
        <Link
          key={item.path}
          href={item.path}
          onClick={() => setOpen(false)}
          className={cn(
            "flex items-center gap-3 px-4 py-3 rounded-lg transition-all",
            isActive
              ? "bg-accent text-accent-foreground shadow-sm"
              : "hover:bg-muted text-muted-foreground hover:text-foreground"
          )}
        >
          <Icon className="w-5 h-5" />
          <span className="text-sm font-medium">{item.label}</span>
        </Link>
      );
    })
  );

  return (
    <div className="min-h-screen flex flex-col bg-secondary/30">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="grid lg:grid-cols-4 gap-6">
          {/* Mobile Menu Button */}
        

          {/* Desktop Sidebar */}
          <aside className="hidden lg:block lg:col-span-1">
            <div className="bg-card rounded-lg shadow-sm p-6 sticky top-24">
              <h3 className="font-semibold text-lg mb-6">Tài khoản của tôi</h3>
              <nav className="space-y-2">
                {renderMenuItems()}
              </nav>
            </div>
          </aside>

          {/* Content */}
          <div className="lg:col-span-3">
            <div className="bg-card rounded-lg shadow-sm">
              {children}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default AccountLayout;
