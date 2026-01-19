"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Mail } from "lucide-react";
import { toast } from "sonner";

const NewsletterSection = () => {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      toast.success("Đăng ký nhận tin thành công!");
      setEmail("");
    }
  };

  return (
    <section className="py-16 bg-gradient-to-br from-blue-50 via-purple-50 to-pink-50 dark:from-blue-950/20 dark:via-purple-950/20 dark:to-pink-950/20">
      <div className="container mx-auto px-4">
        <div className="max-w-2xl mx-auto text-center">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-primary/10 mb-6">
            <Mail className="w-8 h-8 text-primary" />
          </div>
          
          <h2 className="text-2xl md:text-3xl font-bold mb-4">
            LaptopWorld - Thế giới Laptop
          </h2>
          
          <p className="text-muted-foreground mb-8 text-sm md:text-base">
            Đăng ký nhận tin để không bỏ lỡ các chương trình khuyến mãi và sản phẩm mới nhất từ chúng tôi
          </p>

          <form onSubmit={handleSubscribe} className="flex flex-col sm:flex-row gap-3 max-w-md mx-auto">
            <Input
              type="email"
              placeholder="Nhập email của bạn..."
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="flex-1 h-12 px-6 rounded-full"
              required
            />
            <Button 
              type="submit"
              size="lg"
              className="rounded-full px-8 h-12 bg-red-400"
            >
              Đăng ký
            </Button>
          </form>
        </div>
      </div>
    </section>
  );
};

export default NewsletterSection;
