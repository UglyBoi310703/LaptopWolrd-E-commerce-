"use client";

import { Star, Quote } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { useEffect, useState } from "react";

const CustomerReviews = () => {
  const [currentIndex, setCurrentIndex] = useState(0);

  const reviews = [
    {
      id: 1,
      name: "Nguyễn Văn A",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Felix",
      rating: 5,
      comment: "Sản phẩm chất lượng, giao hàng nhanh. Tôi rất hài lòng với dịch vụ của shop!",
      product: "Laptop gaming MSI Stealth 18 HX AI",
      date: "15/11/2025",
    },
    {
      id: 2,
      name: "Trần Thị B",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka",
      rating: 5,
      comment: "Laptop Asus TUF Gaming FX506HC i5 chạy mượt mà, thiết kế đẹp. Rất đáng tiền!",
      product: "Laptop Asus TUF Gaming FX506HC i5",
      date: "12/11/2025",
    },
    {
      id: 3,
      name: "Lê Văn C",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=John",
      rating: 5,
      comment: "Nhân viên tư vấn nhiệt tình, hỗ trợ chu đáo. Sẽ ủng hộ shop lâu dài.",
      product: "Laptop HP 15S-FQ1017TU",
      date: "10/11/2025",
    },
    {
      id: 4,
      name: "Phạm Thị D",
      avatar: "https://api.dicebear.com/7.x/avataaars/svg?seed=Emma",
      rating: 5,
      comment: "Laptop MSI GF63 Thin 11UC-667VN chạy mượt mà, thiết kế đẹp. Rất đáng tiền!",
      product: "Laptop MSI GF63 Thin 11UC-667VN",
      date: "08/11/2025",
    },
  ];

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % reviews.length);
    }, 5000);

    return () => clearInterval(interval);
  }, [reviews.length]);

  const getVisibleReviews = () => {
    const visible = [];
    for (let i = 0; i < 3; i++) {
      const index = (currentIndex + i) % reviews.length;
      visible.push(reviews[index]);
    }
    return visible;
  };

  return (
    <section className="py-12 bg-gradient-glow">
      <div className="container mx-auto px-4">
        <div className="text-center mb-10">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="w-1 h-8 bg-gradient-primary rounded-full" />
            <h2 className="text-2xl md:text-3xl font-bold">Khách hàng nói gì về chúng tôi</h2>
            <div className="w-1 h-8 bg-gradient-primary rounded-full" />
          </div>
          <p className="text-muted-foreground">Hơn 100+ đánh giá 5 sao từ khách hàng</p>
        </div>

        {/* Desktop: Show 3 reviews */}
        <div className="hidden md:grid grid-cols-3 gap-6">
          {getVisibleReviews().map((review, idx) => (
            <Card 
              key={review.id}
              className="p-6 hover:shadow-elegant transition-all duration-300 animate-fade-in border-border/50"
              style={{ animationDelay: `${idx * 0.1}s` }}
            >
              <div className="space-y-4">
                {/* Quote icon */}
                <Quote className="w-8 h-8 text-primary/30" />

                {/* Rating */}
                <div className="flex gap-1">
                  {[...Array(review.rating)].map((_, i) => (
                    <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                  ))}
                </div>

                {/* Comment */}
                <p className="text-sm leading-relaxed min-h-[80px]">"{review.comment}"</p>

                {/* Product */}
                <div className="text-xs text-muted-foreground">
                  Sản phẩm: <span className="text-primary font-medium">{review.product}</span>
                </div>

                {/* User info */}
                <div className="flex items-center gap-3 pt-4 border-t">
                  <Avatar>
                    <AvatarImage src={review.avatar} />
                    <AvatarFallback>{review.name.charAt(0)}</AvatarFallback>
                  </Avatar>
                  <div>
                    <p className="font-semibold text-sm">{review.name}</p>
                    <p className="text-xs text-muted-foreground">{review.date}</p>
                  </div>
                </div>
              </div>
            </Card>
          ))}
        </div>

        {/* Mobile: Show 1 review */}
        <div className="md:hidden">
          <Card className="p-6 border-border/50">
            <div className="space-y-4">
              <Quote className="w-8 h-8 text-primary/30" />

              <div className="flex gap-1">
                {[...Array(reviews[currentIndex].rating)].map((_, i) => (
                  <Star key={i} className="w-5 h-5 fill-yellow-400 text-yellow-400" />
                ))}
              </div>

              <p className="text-sm leading-relaxed">"{reviews[currentIndex].comment}"</p>

              <div className="text-xs text-muted-foreground">
                Sản phẩm: <span className="text-primary font-medium">{reviews[currentIndex].product}</span>
              </div>

              <div className="flex items-center gap-3 pt-4 border-t">
                <Avatar>
                  <AvatarImage src={reviews[currentIndex].avatar} />
                  <AvatarFallback>{reviews[currentIndex].name.charAt(0)}</AvatarFallback>
                </Avatar>
                <div>
                  <p className="font-semibold text-sm">{reviews[currentIndex].name}</p>
                  <p className="text-xs text-muted-foreground">{reviews[currentIndex].date}</p>
                </div>
              </div>
            </div>
          </Card>

          {/* Indicators */}
          <div className="flex justify-center gap-2 mt-6">
            {reviews.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentIndex(idx)}
                className={`h-2 rounded-full transition-all ${
                  idx === currentIndex ? "w-8 bg-primary" : "w-2 bg-border"
                }`}
              />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export default CustomerReviews;
