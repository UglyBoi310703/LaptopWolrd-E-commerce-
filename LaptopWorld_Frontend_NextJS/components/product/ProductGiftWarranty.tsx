"use client";

import Link from "next/link";
import Image from "next/image";

interface GiftProduct {
  name: string;
  image: string;
  link: string;
}

const ProductGiftWarranty = () => {
  // Danh sách quà tặng - có thể lấy từ API hoặc config
  const giftProducts: GiftProduct[] = [
    {
      name: "Balo Laptops.vn",
      image: "https://laptops.vn/wp-content/uploads/2024/06/Thiet-ke-chua-co-ten-e1721149999292.jpg",
      link: "/products/balo-laptops"
    },
    {
      name: "Chuột Không dây DareU LM106G",
      image: "https://laptops.vn/wp-content/uploads/2024/07/Untitled-1-1.jpg",
      link: "/products/chuot-khong-day-dareu-lm106g"
    }
  ];

  const warrantyItems = [
    "1 đổi 1 trong 15 ngày sử dụng",
    "12 Tháng Bảo Hành Phần Cứng",
    "Bảo Dưỡng – Vệ Sinh – Thay Keo Tản Nhiệt Miễn phí trọn đời máy",

  ];

  return (
    <div className="mb-4">
      <div className="space-y-8 md:space-y-10">
        {/* Quà Tặng Section */}
        <div className="bang-quatang">
          <div className="quatang quatang1 mb-6">
            <div className="flex items-center gap-3">
              <div className="w-1 h-8 md:h-10 rounded bg-destructive"></div>
              <p className="text-lg md:text-xl font-bold text-primary">QUÀ TẶNG</p>
            </div>
          </div>
          
          <div className="quatang quatang2">
            <div className="grid grid-cols-2 gap-4 md:gap-6">
              {giftProducts.map((gift, idx) => (
                <div key={idx} className="product-small2 box2">
                  <Link 
                    href={gift.link}
                    className="block bg-secondary rounded-lg overflow-hidden hover:shadow-lg transition-all hover:scale-[1.02]"
                  >
                    <div className="relative w-full aspect-square bg-secondary">
                      <Image
                        src={gift.image}
                        alt={gift.name}
                        fill
                        className="object-contain p-3 md:p-4"
                        sizes="(max-width: 768px) 50vw, 25vw"
                        loading="lazy"
                      />
                    </div>
                    <p className="p-3 md:p-4 text-sm md:text-base text-center font-medium text-foreground line-clamp-2 min-h-[3rem] md:min-h-[3.5rem] flex items-center justify-center">
                      {gift.name}
                    </p>
                  </Link>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bảo Hành Section */}
        <div className="baohanh border-t ">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-1 h-8 md:h-10 rounded bg-destructive"></div>
            <p className="text-lg md:text-xl font-bold text-primary">BẢO HÀNH</p>
          </div>
          <ul className="space-y-3 md:space-y-4">
            {warrantyItems.map((item, idx) => (
              <li key={idx} className="flex items-start gap-3 md:gap-4">
                <span className="text-destructive mt-1.5 font-bold text-lg">•</span>
                <span className="text-sm md:text-base text-muted-foreground flex-1 leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

export default ProductGiftWarranty;

