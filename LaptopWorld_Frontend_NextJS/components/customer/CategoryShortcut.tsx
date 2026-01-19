"use client";

import { Smartphone, Laptop, Watch, Camera, Headphones, Gamepad2, Briefcase, Palette, RefreshCw, Apple, LucideIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { categoryService } from "@/services/categoryService";
import Image from "next/image";
import { toSlug } from "@/lib/slug";

type Category = {
  name: string;
  image_url: string;
  path: string;
};

const CategoryShortcut = () => {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);



  useEffect(() => {
    categoryService.getCategories().then((categories) => {
      setCategories(categories.map((category) => ({
        name: category.name,
        image_url: category.image_url,
        path: `/categories/${category.slug ?? toSlug(category.name)}`,
      })));
    });
  }, []);

  return (
    <section className="py-6 md:py-8 bg-background border-b">
      <div className="container mx-auto px-4">
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3 md:gap-6">
          {categories.map((category) => {
            return (
              <button
                key={category.name}
                onClick={() => router.push(category.path)}
                className="
                  flex flex-col items-center justify-center 
                  gap-2 
                  px-2 py-3           /* nhỏ hơn trên mobile */
                  md:px-4 md:py-4     /* giữ size đẹp trên desktop */
                  bg-background 
                  border border-border 
                  rounded-xl           /* bo góc nhẹ hơn */
                  hover:shadow-lg 
                  active:scale-95 
                  transition-all duration-200 
                  group
                "
              >
                {/* Icon category */}
                <Image src={category.image_url} alt={category.name} width={64} height={64} className="w-12 h-12 md:w-16 md:h-16 text-foreground group-hover:scale-110 transition-transform object-contain" />

                <span className="
                  text-[13px] leading-tight     /* cực nhỏ gọn mobile */
                  md:text-sm 
                  font-medium 
                  text-center 
                  text-foreground
                ">
                  {category.name}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default CategoryShortcut;