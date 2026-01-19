"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Header from "@/components/customer/Header";
import Footer from "@/components/customer/Footer";
import { ArrowLeft, FileText } from "lucide-react";
import { settingsService, type PolicyResponse } from "@/services/settingsService";
import { toast } from "sonner";

export default function PolicyDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(params);
  const router = useRouter();
  const [policy, setPolicy] = useState<PolicyResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let isMounted = true;
    const fetchPolicy = async () => {
      try {
        setLoading(true);
        const data = await settingsService.getPolicyBySlug(slug);
        if (!isMounted) return;
        setPolicy(data);
      } catch (error: any) {
        console.error("Failed to load policy:", error);
        if (!isMounted) return;
        toast.error("Không tìm thấy chính sách", {
          description: error?.message || "Chính sách này không tồn tại hoặc đã bị xóa.",
        });
        // Redirect to about page after 2 seconds
        setTimeout(() => {
          router.push("/about");
        }, 2000);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchPolicy();
    return () => {
      isMounted = false;
    };
  }, [slug, router]);

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
          <div className="max-w-4xl mx-auto">
            <div className="animate-pulse">
              <div className="h-8 bg-gray-200 rounded w-32 mb-6"></div>
              <div className="h-10 bg-gray-200 rounded w-3/4 mb-4"></div>
              <div className="space-y-3">
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded"></div>
                <div className="h-4 bg-gray-200 rounded w-5/6"></div>
              </div>
            </div>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  if (!policy) {
    return (
      <div className="min-h-screen flex flex-col">
        <Header />
        <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
          <div className="max-w-4xl mx-auto text-center">
            <FileText className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
            <h1 className="text-2xl font-semibold mb-2">Không tìm thấy chính sách</h1>
            <p className="text-muted-foreground mb-6">
              Chính sách này không tồn tại hoặc đã bị xóa.
            </p>
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-primary hover:underline"
            >
              <ArrowLeft className="w-4 h-4" />
              Quay lại trang giới thiệu
            </Link>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 container mx-auto px-4 py-8 mt-14 md:mt-16">
        <div className="max-w-4xl mx-auto">
          {/* Back button */}
          <Link
            href="/about"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-primary mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại trang giới thiệu</span>
          </Link>

          {/* Policy content */}
          <article className="bg-background border rounded-lg p-6 md:p-8">
            <header className="mb-6 pb-6 border-b">
              <h1 className="text-3xl md:text-4xl font-semibold mb-2">{policy.title}</h1>
              {policy.updated_at && (
                <p className="text-sm text-muted-foreground">
                  Cập nhật lần cuối:{" "}
                  {new Date(policy.updated_at).toLocaleDateString("vi-VN", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })}
                </p>
              )}
            </header>

            <div
              className="prose prose-sm md:prose-base max-w-none text-muted-foreground"
              dangerouslySetInnerHTML={{ __html: policy.content }}
              style={{
                lineHeight: "1.8",
              }}
            />
          </article>

          {/* Related policies link */}
          <div className="mt-8 text-center">
            <Link
              href="/about"
              className="inline-flex items-center gap-2 text-primary hover:underline"
            >
              <FileText className="w-4 h-4" />
              <span>Xem tất cả chính sách</span>
            </Link>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

