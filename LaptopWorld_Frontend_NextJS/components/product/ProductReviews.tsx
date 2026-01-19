"use client";

import { useEffect, useMemo, useState } from "react";
import { Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { reviewService } from "@/services/reviewService";
import { ReviewResponseDto } from "@/types/api";
import { toast } from "sonner";

interface ProductReviewsProps {
  productId: number;
  productName?: string;
  isLoggedIn: boolean;
  currentUserId?: number;
  onSummaryChange?: (summary: { count: number; average: number }) => void;
  pageSize?: number;
  enableSubmit?: boolean;
}

const DEFAULT_PAGE_SIZE = 10;

export function ProductReviews({
  productId,
  productName,
  isLoggedIn,
  currentUserId,
  onSummaryChange,
  pageSize = DEFAULT_PAGE_SIZE,
  enableSubmit = true,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<ReviewResponseDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [average, setAverage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [orderId, setOrderId] = useState("");

  const currentUserReview = useMemo(
    () => reviews.find((r) => (r.user_id ?? r.user?.user_id) === currentUserId),
    [reviews, currentUserId]
  );

  const formatDate = (value?: string | null) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleDateString("vi-VN");
    } catch {
      return "";
    }
  };

  const loadReviews = async (pageToLoad: number = 1) => {
    setLoading(true);
    try {
      const res = await reviewService.getProductReviews(productId, {
        page: pageToLoad,
        limit: pageSize,
      });

      const items = res.items ?? [];
      const totalReviews = res.total ?? items.length;
      const avg =
        res.averageRating ??
        (items.length
          ? items.reduce((sum, item) => sum + (item.rating ?? 0), 0) / items.length
          : 0);

      setReviews(items);
      setTotal(totalReviews);
      setTotalPages(res.totalPages ?? 1);
      setAverage(avg);
      setPage(pageToLoad);

      onSummaryChange?.({
        count: totalReviews,
        average: avg,
      });
    } catch (err: any) {
      console.error("Failed to load reviews", err);
      toast.error(err?.message || "Không thể tải đánh giá");
      setReviews([]);
      setTotal(0);
      setTotalPages(1);
      onSummaryChange?.({ count: 0, average: 0 });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setPage(1);
    loadReviews(1);
  }, [productId]);

  useEffect(() => {
    if (currentUserReview) {
      setRating(currentUserReview.rating ?? 5);
      setComment(currentUserReview.comment ?? "");
      setOrderId(String(currentUserReview.order_id ?? ""));
    }
  }, [currentUserReview]);

  const handleSubmit = async () => {
    if (!enableSubmit) return;
    if (!isLoggedIn) {
      toast.warning("Vui lòng đăng nhập để gửi đánh giá");
      return;
    }

    if (!rating || rating < 1 || rating > 5) {
      toast.error("Vui lòng chọn số sao hợp lệ (1-5)");
      return;
    }

    if (!currentUserReview && !orderId) {
      toast.error("Vui lòng nhập mã đơn hàng đã mua sản phẩm");
      return;
    }

    try {
      setSubmitting(true);
      let response: ReviewResponseDto;

      if (currentUserReview) {
        response = await reviewService.updateReview(currentUserReview.review_id, {
          rating,
          comment,
        });
        toast.success("Đã cập nhật đánh giá");
      } else {
        response = await reviewService.addReview({
          product_id: productId,
          order_id: Number(orderId),
          rating,
          comment,
        });
        toast.success("Đã gửi đánh giá");
      }

      if (response.flagged || response.is_visible === false) {
        toast.warning(
          "Nội dung cần kiểm duyệt thêm, đánh giá tạm thời bị ẩn.",
          {
            description: "Admin sẽ xem xét và thông báo cho bạn nếu cần.",
          }
        );
      }

      await loadReviews(1);
    } catch (err: any) {
      console.error("Submit review failed", err);
      toast.error(err?.message || "Không thể gửi đánh giá");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      {enableSubmit && (
        <div className="rounded-lg border p-4 md:p-6 space-y-4">
          <div className="space-y-2">
            <h3 className="text-lg font-semibold">Viết đánh giá</h3>
            <p className="text-sm text-muted-foreground">
              Chỉ người đã mua {productName || "sản phẩm"} mới gửi được đánh giá.
              Nhập đúng mã đơn hàng chứa sản phẩm này để hệ thống xác thực.
            </p>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {[...Array(5)].map((_, idx) => {
                const value = idx + 1;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setRating(value)}
                    className="focus:outline-none"
                  >
                    <Star
                      className={`w-6 h-6 ${
                        value <= rating
                          ? "text-yellow-400 fill-yellow-400"
                          : "text-gray-300"
                      }`}
                    />
                  </button>
                );
              })}
              <span className="text-sm text-muted-foreground ml-2">
                {rating} / 5
              </span>
            </div>

            {!currentUserReview && (
              <Input
                type="number"
                value={orderId}
                onChange={(e) => setOrderId(e.target.value)}
                placeholder="Mã đơn hàng chứa sản phẩm này"
              />
            )}

            <Textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Chia sẻ cảm nhận của bạn (tối thiểu 10 ký tự)"
              rows={4}
            />

            <div className="flex items-center gap-2">
              <Button onClick={handleSubmit} disabled={submitting}>
                {submitting ? "Đang gửi..." : currentUserReview ? "Cập nhật" : "Gửi đánh giá"}
              </Button>
              {currentUserReview && (
                <span className="text-xs text-muted-foreground">
                  Bạn đã đánh giá đơn hàng #{currentUserReview.order_id}
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-lg font-semibold">Đánh giá từ khách hàng</h3>
            <p className="text-sm text-muted-foreground">
              {total} đánh giá • Điểm trung bình: {average.toFixed(1)} / 5
            </p>
          </div>
          {totalPages > 1 && (
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadReviews(Math.max(1, page - 1))}
                disabled={loading || page === 1}
              >
                Trước
              </Button>
              <span className="text-sm text-muted-foreground">
                Trang {page}/{totalPages}
              </span>
              <Button
                variant="outline"
                size="sm"
                onClick={() => loadReviews(Math.min(totalPages, page + 1))}
                disabled={loading || page === totalPages}
              >
                Sau
              </Button>
            </div>
          )}
        </div>

        {loading && <div className="text-sm text-muted-foreground">Đang tải đánh giá...</div>}

        {!loading && reviews.length === 0 && (
          <div className="text-sm text-muted-foreground">Chưa có đánh giá cho sản phẩm này</div>
        )}

        {!loading && reviews.length > 0 && (
          <div className="space-y-6">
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
                      {review.flagged && (
                        <p className="text-xs text-amber-600 mt-2">
                          Đánh giá đang chờ kiểm duyệt thêm ({review.flag_reason || "flagged"})
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

export default ProductReviews;

