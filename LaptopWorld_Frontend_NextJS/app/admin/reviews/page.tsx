"use client";

import { useEffect, useState } from "react";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { useRequireRole } from "@/hooks/useAuth";
import { reviewService } from "@/services/reviewService";
import { ReviewResponseDto } from "@/types/api";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, Trash2 } from "lucide-react";
import { PaginationControls } from "@/components/ui/pagination-controls";

const PAGE_SIZE = 10;

export default function AdminFlaggedReviewsPage() {
  const authorized = useRequireRole("ADMIN");
  const [reviews, setReviews] = useState<ReviewResponseDto[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);

  const formatDate = (value?: string | null) => {
    if (!value) return "";
    try {
      return new Date(value).toLocaleString("vi-VN");
    } catch {
      return "";
    }
  };

  const loadFlaggedReviews = async () => {
    setLoading(true);
    try {
      const res = await reviewService.getFlaggedReviews({
        page,
        limit: PAGE_SIZE,
      });
      const items = res.items ?? [];
      setReviews(items);
      setTotalPages(res.totalPages ?? 1);
      setTotal(res.total ?? items.length);
    } catch (err: any) {
      console.error("Failed to load flagged reviews", err);
      toast.error(err?.message || "Không thể tải danh sách review vi phạm");
      setReviews([]);
    } finally {
      setLoading(false);
    }
  };

  // Load reviews when page changes
  useEffect(() => {
    if (authorized) {
      loadFlaggedReviews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authorized, page]);

  const handleDelete = async (reviewId: number) => {
    const reason = window.prompt("Lý do xoá review này?", "Nội dung không phù hợp");
    if (reason === null) return;

    try {
      setLoading(true);
      await reviewService.deleteReview(reviewId, reason || undefined);
      toast.success("Đã xoá review");
      // Reload current page
      loadFlaggedReviews();
    } catch (err: any) {
      console.error("Delete review failed", err);
      toast.error(err?.message || "Không thể xoá review");
    } finally {
      setLoading(false);
    }
  };

  if (!authorized) return null;

  return (
    <AdminLayout>
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">Review bị flag</h1>
            <p className="text-sm text-muted-foreground">
              Danh sách review vi phạm hoặc cần kiểm duyệt thủ công
            </p>
          </div>
        </div>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Danh sách</CardTitle>
            {loading && <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />}
          </CardHeader>
          <CardContent className="p-0">
            {!loading && reviews.length === 0 && (
              <div className="p-6 text-sm text-muted-foreground">Không có review nào bị flag</div>
            )}

            {!loading && reviews.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-muted/50">
                    <tr>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Sản phẩm</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Người dùng</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Nội dung</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Lý do</th>
                      <th className="text-left py-3 px-4 font-medium text-muted-foreground">Thời gian</th>
                      <th className="text-right py-3 px-4 font-medium text-muted-foreground">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody>
                    {reviews.map((review) => (
                      <tr key={review.review_id} className="border-b">
                        <td className="py-3 px-4">
                          <div className="font-semibold">
                            {review.product?.name || review.product?.product_name || "—"}
                          </div>
                          <div className="text-xs text-muted-foreground">#{review.product_id}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-semibold">{review.user?.full_name || "Người dùng"}</div>
                          <div className="text-xs text-muted-foreground">#{review.user_id}</div>
                        </td>
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2 mb-1">
                            <Badge variant="secondary">{review.rating} ★</Badge>
                            {!review.is_visible && (
                              <Badge variant="outline" className="text-amber-600 border-amber-200">
                                Đang ẩn
                              </Badge>
                            )}
                          </div>
                          <p className="text-muted-foreground max-w-xs line-clamp-3">{review.comment}</p>
                        </td>
                        <td className="py-3 px-4 text-sm">
                          <div className="font-medium">{review.flag_reason || "Flagged"}</div>
                          {review.deleted_reason && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Đã xoá: {review.deleted_reason}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 text-sm text-muted-foreground">
                          {formatDate(review.flagged_at)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => handleDelete(review.review_id)}
                            disabled={loading}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Xoá
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {totalPages > 1 && (
          <Card>
            <CardContent>
              <PaginationControls
                page={page}
                totalPages={totalPages}
                total={total}
                limit={PAGE_SIZE}
                onPageChange={setPage}
                loading={loading}
              />
            </CardContent>
          </Card>
        )}
      </div>
    </AdminLayout>
  );
}












