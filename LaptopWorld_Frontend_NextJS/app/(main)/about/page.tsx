"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { Truck, RotateCcw, ShieldCheck, Users, FileText, ChevronRight } from "lucide-react";
import { settingsService, type PolicyResponse } from "@/services/settingsService";

const About = () => {
  const router = useRouter();
  const [policies, setPolicies] = useState<PolicyResponse[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchPolicies = async () => {
      try {
        const data = await settingsService.listPolicies(true); // Chỉ lấy các chính sách đang active
        // Sắp xếp theo order nếu có
        const sorted = data.sort((a, b) => (a.order || 0) - (b.order || 0));
        setPolicies(sorted);
      } catch (error) {
        console.error("Failed to fetch policies:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPolicies();
  }, []);

  const handlePolicyClick = (slug: string) => {
    router.push(`/about/policy/${slug}`);
  };

  // Icon mapping cho các loại chính sách phổ biến
  const getIcon = (slug: string) => {
    const slugLower = slug.toLowerCase();
    if (slugLower.includes("giao-hang") || slugLower.includes("van-chuyen")) {
      return Truck;
    }
    if (slugLower.includes("bao-hanh") || slugLower.includes("doi-tra")) {
      return RotateCcw;
    }
    if (slugLower.includes("chinh-hang") || slugLower.includes("chất-lượng")) {
      return ShieldCheck;
    }
    if (slugLower.includes("tu-van") || slugLower.includes("ho-tro")) {
      return Users;
    }
    return FileText;
  };

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="grid lg:grid-cols-2 gap-12 items-center mb-20">
          <div>
            <h1 className="text-4xl font-semibold mb-6">Câu chuyện của chúng tôi</h1>
            <div className="space-y-4 text-muted-foreground">
              <p>
                Ra mắt vào năm 2018, LaptopWorld là địa chỉ tin cậy hàng đầu về laptop tại Việt Nam.
                Với sứ mệnh mang đến những sản phẩm laptop chất lượng cao từ các thương hiệu uy tín,
                chúng tôi đã phục vụ hơn 10,000 khách hàng trên toàn quốc. LaptopWorld tự hào là
                đối tác chính thức của hơn 10 thương hiệu laptop hàng đầu thế giới.
              </p>
              <p>
                Chúng tôi cung cấp hơn 500 mẫu laptop đa dạng từ laptop văn phòng, laptop gaming,
                laptop đồ họa đến laptop cao cấp. Mỗi sản phẩm đều được kiểm tra kỹ lưỡng và
                cam kết chính hãng 100%. Đội ngũ tư vấn chuyên nghiệp luôn sẵn sàng hỗ trợ bạn
                tìm được chiếc laptop phù hợp nhất với nhu cầu và ngân sách.
              </p>

              {/* Policies section */}
              <div className="mt-6">
                <h2 className="text-2xl font-semibold mb-4">Chính sách của chúng tôi</h2>
                {loading ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="flex gap-4 p-4 border rounded-lg items-start bg-background animate-pulse">
                        <div className="w-6 h-6 bg-gray-200 rounded mt-1"></div>
                        <div className="flex-1">
                          <div className="h-4 bg-gray-200 rounded w-3/4 mb-2"></div>
                          <div className="h-3 bg-gray-200 rounded w-full"></div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : policies.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {policies.map((policy) => {
                      const Icon = getIcon(policy.slug);
                      // Lấy phần mô tả ngắn từ content (lấy 100 ký tự đầu)
                      const shortDescription = policy.content
                        ? policy.content.replace(/<[^>]*>/g, "").substring(0, 100) + "..."
                        : "Xem chi tiết chính sách";

                      return (
                        <button
                          key={policy.policy_id}
                          onClick={() => handlePolicyClick(policy.slug)}
                          className="flex gap-4 p-4 border rounded-lg items-start bg-background hover:border-primary transition-colors text-left group"
                        >
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between gap-2">
                              <h4 className="font-semibold group-hover:text-primary transition-colors">
                                {policy.title}
                              </h4>
                              <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary group-hover:translate-x-1 transition-all flex-shrink-0" />
                            </div>
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {shortDescription}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <p>Chưa có chính sách nào được công bố.</p>
                  </div>
                )}
              </div>
            </div>
          </div>
          <div className="bg-primary/10 rounded-lg aspect-[4/3]">
            <img
              src="https://laptopaz.vn/media/product/4297_"
              alt="LaptopWorld - Thế giới laptop của bạn"
              className="w-full h-full object-cover rounded-lg"
            />
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
};

export default About;
