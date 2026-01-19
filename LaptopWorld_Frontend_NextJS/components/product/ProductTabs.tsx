import React from "react";
import { Star } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import type { ProductResponseDto } from "@/types/api";

interface ProductTabsProps {
  product: ProductResponseDto;
  specificationLabels?: Record<string, { label: string; unit?: string; order?: number }>;
  isMobile?: boolean;
  reviewsContent?: React.ReactNode;
  reviewCount?: number;
}

const ProductTabs = ({
  product,
  specificationLabels,
  isMobile = false,
  reviewsContent,
  reviewCount: reviewCountProp,
}: ProductTabsProps) => {
  const descriptionContent = (
    <div className="prose max-w-none">
      <p className="text-muted-foreground leading-relaxed mb-4">
        {product.short_description || `${product.product_name} là sản phẩm chất lượng cao với cấu hình vượt trội,
        mang đến trải nghiệm tuyệt vời cho người dùng.`}
      </p>
    </div>
  );

  const reviews = Array.isArray(product.reviews) ? product.reviews : [];
  const reviewCount = typeof reviewCountProp === "number" ? reviewCountProp : reviews.length;
  const formatDate = (value?: string) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleDateString("vi-VN");
    } catch {
      return "";
    }
  };

  // Render specifications dynamically
  const renderSpecifications = () => {
    if (!product.specifications || Object.keys(product.specifications).length === 0) {
      return (
        <div className="text-muted-foreground text-center py-8">
          Chưa có thông tin thông số kỹ thuật
        </div>
      );
    }

    const specs = Object.entries(product.specifications).map(([key, value]) => {
      const label = specificationLabels?.[key]?.label || key;
      const unit = specificationLabels?.[key]?.unit;
      const order = specificationLabels?.[key]?.order || 999;
      const displayValue = unit ? `${value} ${unit}` : value;

      return { key, label, value: displayValue, order };
    });

    // Sort by order
    specs.sort((a, b) => a.order - b.order);

    // Split into two columns
    const midPoint = Math.ceil(specs.length / 2);
    const leftColumn = specs.slice(0, midPoint);
    const rightColumn = specs.slice(midPoint);

    return (
      <div className="grid md:grid-cols-2 gap-4 md:gap-6">
        <div className="space-y-4">
          {leftColumn.map(({ key, label, value }) => (
            <div key={key} className="flex justify-between py-3 border-b text-sm md:text-base">
              <span className="font-medium">{label}</span>
              <span className="text-muted-foreground">{value}</span>
            </div>
          ))}
        </div>
        <div className="space-y-4">
          {rightColumn.map(({ key, label, value }) => (
            <div key={key} className="flex justify-between py-3 border-b text-sm md:text-base">
              <span className="font-medium">{label}</span>
              <span className="text-muted-foreground">{value}</span>
            </div>
          ))}
        </div>
      </div>
    );
  };

  const specificationsContent = renderSpecifications();

  const fallbackReviewsContent = (
    <div className="space-y-6">
      {reviews.length === 0 && (
        <div className="text-muted-foreground text-sm md:text-base">
          Chưa có đánh giá cho sản phẩm này
        </div>
      )}

      {reviews.map((review) => {
        const initials = review.user?.full_name
          ? review.user.full_name
              .split(" ")
              .map((part: string) => part.charAt(0))
              .join("")
              .slice(0, 2)
              .toUpperCase()
          : "NV";

        return (
          <div key={review.review_id} className="border-b pb-6 last:border-b-0">
            <div className="flex items-center gap-4">
              <div className="w-10 h-10 md:w-12 md:h-12 bg-primary rounded-full flex items-center justify-center text-primary-foreground font-semibold text-sm md:text-base">
                {initials}
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between mb-2">
                  <h4 className="font-semibold text-sm md:text-base">
                    {review.user?.full_name || "Người dùng"}
                  </h4>
                  <span className="text-xs md:text-sm text-muted-foreground">
                    {formatDate(review.createdAt)}
                  </span>
                </div>
                <div className="flex mb-2">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3 h-3 md:w-4 md:h-4 ${
                        i < Math.round(review.rating ?? 0)
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <p className="text-sm md:text-base text-muted-foreground">
                  {review.comment}
                </p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );

  const reviewsContentNode = reviewsContent ?? fallbackReviewsContent;

  // Mobile: Accordion layout
  if (isMobile) {
    return (
      <Accordion type="single" collapsible className="w-full">
        <AccordionItem value="description">
          <AccordionTrigger className="text-base font-medium">
            Mô tả chi tiết
          </AccordionTrigger>
          <AccordionContent>{descriptionContent}</AccordionContent>
        </AccordionItem>
        
        <AccordionItem value="specifications">
          <AccordionTrigger className="text-base font-medium">
            Thông số kỹ thuật
          </AccordionTrigger>
          <AccordionContent>{specificationsContent}</AccordionContent>
        </AccordionItem>
        
        <AccordionItem value="reviews">
          <AccordionTrigger className="text-base font-medium">
            Đánh giá ({reviewCount})
          </AccordionTrigger>
          <AccordionContent>{reviewsContentNode}</AccordionContent>
        </AccordionItem>
      </Accordion>
    );
  }

  // Desktop & Tablet: Tabs layout
  return (
    <Tabs defaultValue="description" className="w-full">
      <TabsList className="w-full justify-start border-b rounded-none h-auto p-0 bg-transparent">
        <TabsTrigger 
          value="description"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 md:px-8 py-3 md:py-4 text-sm md:text-base"
        >
          Mô tả chi tiết
        </TabsTrigger>
        <TabsTrigger 
          value="specifications"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 md:px-8 py-3 md:py-4 text-sm md:text-base"
        >
          Thông số kỹ thuật
        </TabsTrigger>
        <TabsTrigger 
          value="reviews"
          className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent px-6 md:px-8 py-3 md:py-4 text-sm md:text-base"
        >
          Đánh giá ({reviewCount})
        </TabsTrigger>
      </TabsList>
      
      <TabsContent value="description" className="py-6 md:py-8">
        {descriptionContent}
      </TabsContent>
      
      <TabsContent value="specifications" className="py-6 md:py-8">
        {specificationsContent}
      </TabsContent>
      
      <TabsContent value="reviews" className="py-6 md:py-8">
        {reviewsContentNode}
      </TabsContent>
    </Tabs>
  );
};

export default ProductTabs;
