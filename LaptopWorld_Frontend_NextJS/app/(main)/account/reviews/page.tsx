"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import AccountLayout from "@/components/customer/AccountLayout";
import { reviewService } from "@/services/reviewService";
import { ReviewResponseDto } from "@/types/api";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Star, RefreshCw, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const PAGE_SIZE = 10;

export default function AccountReviewsPage() {
  const { isLoggedIn } = useAuth();
  const router = useRouter();
  const [reviews, setReviews] = useState<ReviewResponseDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formRating, setFormRating] = useState(5);
  const [formComment, setFormComment] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const isEditing = useMemo(() => editingId !== null, [editingId]);

  const loadReviews = async (pageToLoad: number = 1) => {
    setLoading(true);
    try {
      const res = await reviewService.getMyReviews({
        page: pageToLoad,
        limit: PAGE_SIZE,
      });
      setReviews(res.items ?? []);
      setPage(res.page ?? pageToLoad);
      setTotalPages(res.totalPages ?? 1);
    } catch (err: any) {
      toast.error(err?.message || "Không thể tải danh sách đánh giá");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isLoggedIn) loadReviews(1);
  }, [isLoggedIn]);

  const startEdit = (review: ReviewResponseDto) => {
    setEditingId(review.review_id);
    setFormRating(review.rating ?? 5);
    setFormComment(review.comment ?? "");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setFormRating(5);
    setFormComment("");
  };

  const handleSave = async () => {
    if (!editingId) return;
    try {
      setSubmitting(true);
      const updated = await reviewService.updateReview(editingId, {
        rating: formRating,
        comment: formComment,
      });
      toast.success("Đã cập nhật đánh giá");
      
      // Merge updated data with existing review to preserve fields like product, order_id, etc.
      setReviews((prev) => prev.map((r) => {
        if (r.review_id === editingId) {
          return {
            ...r, // Keep existing fields (product, order_id, etc.)
            ...updated, // Override with updated fields (rating, comment, flagged, etc.)
            product: updated.product || r.product, // Preserve product if not in response
          };
        }
        return r;
      }));
      
      cancelEdit();
      if (updated.flagged || updated.is_visible === false) {
        toast.warning("Đánh giá cần kiểm duyệt thêm, tạm thời bị ẩn.");
      }
    } catch (err: any) {
      toast.error(err?.message || "Không thể cập nhật đánh giá");
    } finally {
      setSubmitting(false);
    }
  };

  if (!isLoggedIn) {
    return (
      <AccountLayout>
        <div className="p-6 space-y-4">
          <h2 className="text-xl font-semibold">Đánh giá của tôi</h2>
          <p className="text-muted-foreground text-sm">
            Vui lòng <Link href="/login" className="text-primary underline">đăng nhập</Link> để xem đánh giá của bạn.
          </p>
        </div>
      </AccountLayout>
    );
  }

  return (
    <AccountLayout>
      <div >
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <button onClick={() => router.push("/account")} className="hover:bg-red-500 hover:text-white p-2 rounded-lg transition-colors shrink-0">
              <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
            </button>
            <div>
              <h2 className="text-xl font-semibold">Đánh giá của tôi</h2>
              <p className="text-sm text-muted-foreground">Xem và chỉnh sửa đánh giá bạn đã gửi</p>
            </div>
          </div>
          <Button variant="outline" size="sm" onClick={() => loadReviews(page)} disabled={loading}>
            <RefreshCw className="w-4 h-4 mr-2" /> Làm mới
          </Button>
        </div>

        {loading && <div className="text-sm text-muted-foreground">Đang tải đánh giá...</div>}

        {!loading && reviews.length === 0 && (
          <Card className="p-6 text-sm text-muted-foreground">
            Bạn chưa có đánh giá nào. Hãy mua hàng và chia sẻ trải nghiệm!
          </Card>
        )}

        {!loading && reviews.length > 0 && (
          <div className="space-y-4">
            {reviews.map((review) => {
              const isCurrentEditing = editingId === review.review_id;
              const displayRating = isCurrentEditing ? formRating : review.rating ?? 0;

              return (
                <Card key={review.review_id} className="p-4 space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-semibold">
                          {review.product?.name || review.product?.product_name || "Sản phẩm"}
                        </h3>
                        <Badge variant="secondary">#{review.product?.slug}</Badge>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Đơn hàng #{review.order_id}
                      </p>
                    </div>
                    {review.flagged && (
                      <Badge variant="outline" className="text-amber-600 border-amber-200">
                        Đang kiểm duyệt
                      </Badge>
                    )}
                    {!review.is_visible && !review.flagged && (
                      <Badge variant="outline" className="text-muted-foreground">
                        Đang ẩn
                      </Badge>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {[...Array(5)].map((_, idx) => {
                      const value = idx + 1;
                      return (
                        <button
                          key={value}
                          type="button"
                          className="focus:outline-none"
                          disabled={!isCurrentEditing}
                          onClick={() => isCurrentEditing && setFormRating(value)}
                        >
                          <Star
                            className={`w-5 h-5 ${
                              value <= displayRating ? "text-yellow-400" : "text-gray-300"
                            }`}
                            fill={value <= displayRating ? "currentColor" : "none"}
                            strokeWidth={1.5}
                          />
                        </button>
                      );
                    })}
                    <span className="text-xs text-muted-foreground">{displayRating} / 5</span>
                  </div>

                  {isCurrentEditing ? (
                    <Textarea
                      value={formComment}
                      onChange={(e) => setFormComment(e.target.value)}
                      rows={3}
                    />
                  ) : (
                    <p className="text-sm text-muted-foreground">{review.comment}</p>
                  )}

                  <div className="flex items-center gap-2">
                    {isCurrentEditing ? (
                      <>
                        <Button size="sm" onClick={handleSave} disabled={submitting}>
                          {submitting ? "Đang lưu..." : "Lưu"}
                        </Button>
                        <Button size="sm" variant="outline" onClick={cancelEdit} disabled={submitting}>
                          Hủy
                        </Button>
                      </>
                    ) : (
                      <>
                        <Button size="sm" variant="outline" asChild>
                          <Link href={`/products/${review.product?.slug}`}>Xem sản phẩm</Link>
                        </Button>
                        <Button size="sm" onClick={() => startEdit(review)}>
                          Chỉnh sửa
                        </Button>
                      </>
                    )}
                  </div>
                </Card>
              );
            })}
          </div>
        )}

        {totalPages > 1 && (
          <div className="flex items-center gap-2 justify-end">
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
    </AccountLayout>
  );
}

