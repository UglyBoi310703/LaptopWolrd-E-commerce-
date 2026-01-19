"use client";
import { useState, useEffect } from "react";
import { useRequireRole } from "@/hooks/useAuth";
import { AdminLayout } from "@/components/admin/AdminLayout";
import { SettingsLayout } from "../SettingsLayout";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  FileText,
  Save,
  ChevronLeft,
  Plus,
  Edit,
  Trash2,
  Eye,
  X,
  Loader2,
  ToggleRight,
  MoreVertical,
  ChevronUp,
  ChevronDown,
} from "lucide-react";
import Link from "next/link";
import { settingsService } from "@/services/settingsService";

interface Policy {
  policy_id: number;
  title: string;
  slug?: string;
  content: string;
  is_active: boolean;
  order: number;
  created_at?: string;
  updated_at?: string;
}

interface PolicyFormData {
  title: string;
  slug: string;
  content: string;
  is_active: boolean;
}

export default function PoliciesSettingsPage() {
  const authorized = useRequireRole("ADMIN");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [policies, setPolicies] = useState<Policy[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [viewingPolicy, setViewingPolicy] = useState<Policy | null>(null);
  const [formData, setFormData] = useState<PolicyFormData>({
    title: "",
    slug: "",
    content: "",
    is_active: true,
  });

  // Fetch policies
  const fetchPolicies = async () => {
    try {
      setLoading(true);
      const data = await settingsService.listPolicies();
      const sorted = data.sort((a, b) => a.order - b.order);
      setPolicies(sorted as Policy[]);
    } catch (err) {
      toast.error("Lỗi khi tải danh sách chính sách");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (authorized) {
      fetchPolicies();
    }
  }, [authorized]);

  // Generate slug
  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[đĐ]/g, "d")
      .replace(/[^a-z0-9\s-]/g, "")
      .replace(/\s+/g, "-")
      .replace(/-+/g, "-")
      .trim();
  };

  const handleTitleChange = (title: string) => {
    setFormData({
      ...formData,
      title,
      slug: generateSlug(title),
    });
  };

  // Submit form: tạo hoặc cập nhật
  const handleSubmit = async () => {
    if (!formData.title.trim()) return toast.error("Vui lòng nhập tiêu đề");
    if (!formData.content.trim()) return toast.error("Vui lòng nhập nội dung");

    setSaving(true);
    try {
      if (editingId) {
        await settingsService.updatePolicy(editingId, {
          title: formData.title,
          slug: formData.slug,
          content: formData.content,
          is_active: formData.is_active,
        });
        toast.success("Đã cập nhật chính sách!");
      } else {
        await settingsService.createPolicy({
          title: formData.title,
          slug: formData.slug,
          content: formData.content,
          is_active: formData.is_active,
          order: policies.length + 1,
        });
        toast.success("Đã thêm chính sách mới!");
      }
      
      await fetchPolicies();
      handleCancel();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || "Có lỗi xảy ra");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (policy: Policy) => {
    setEditingId(policy.policy_id);
    setFormData({
      title: policy.title,
      slug: policy.slug || generateSlug(policy.title),
      content: policy.content,
      is_active: policy.is_active,
    });
    setShowForm(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    const promise = settingsService.deletePolicy(id);
    
    toast.promise(
      promise,
      {
        loading: 'Đang xóa chính sách...',
        success: () => {
          fetchPolicies();
          return 'Đã xóa chính sách thành công!';
        },
        error: () => 'Xóa thất bại',
      }
    );
  };

  const handleToggle = async (id: number, current: boolean) => {
    try {
      await settingsService.togglePolicy(id, !current);
      setPolicies(policies.map(p => p.policy_id === id ? { ...p, is_active: !current } : p));
      toast.success(current ? "Đã tắt chính sách" : "Đã bật chính sách");
    } catch (err) {
      toast.error("Không thể thay đổi trạng thái");
    }
  };

  const handleMove = async (id: number, direction: "up" | "down") => {
    const index = policies.findIndex(p => p.policy_id === id);
    if ((direction === "up" && index === 0) || (direction === "down" && index === policies.length - 1)) return;

    const newPolicies = [...policies];
    const [moved] = newPolicies.splice(index, 1);
    const newIndex = direction === "up" ? index - 1 : index + 1;
    newPolicies.splice(newIndex, 0, moved);
    const updated = newPolicies.map((p, i) => ({ ...p, order: i + 1 }));
    setPolicies(updated);

    try {
      await Promise.all(
        updated.map((p) =>
          settingsService.updatePolicy(p.policy_id, { order: p.order })
        )
      );
      toast.success("Đã cập nhật thứ tự!");
    } catch (err) {
      toast.error("Cập nhật thứ tự thất bại");
      fetchPolicies();
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setFormData({ title: "", slug: "", content: "", is_active: true });
  };

  if (!authorized) return null;
  const DeleteConfirmDialog = ({ policy }: { policy: Policy }) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-red-600">
          <Trash2 className="w-4 h-4" />
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
        <AlertDialogDescription>
          Bạn có chắc chắn muốn xóa chính sách "<strong>{policy.title}</strong>"?<br />
          Hành động này <span className="text-red-600 font-medium">không thể hoàn tác</span>.
        </AlertDialogDescription>
        <div className="flex gap-3 justify-end mt-4">
          <AlertDialogCancel>Hủy</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => handleDelete(policy.policy_id)}
            className="bg-red-600 hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4 mr-2" />
            Xóa vĩnh viễn
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
  const DeleteMenuItem = ({ policy }: { policy: Policy }) => (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <DropdownMenuItem
          className="text-red-600"
          onSelect={(e) => e.preventDefault()}
        >
          <Trash2 className="w-4 h-4 mr-2" /> Xóa
        </DropdownMenuItem>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogTitle>Xác nhận xóa</AlertDialogTitle>
        <AlertDialogDescription>
          Xóa chính sách "{policy.title}" vĩnh viễn?
        </AlertDialogDescription>
        <div className="flex gap-2 justify-end">
          <AlertDialogCancel>Hủy</AlertDialogCancel>
          <AlertDialogAction
            onClick={() => handleDelete(policy.policy_id)}
            className="bg-red-600"
          >
            Xóa
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
  return (
    <AdminLayout>
      <div className="container mx-auto py-4 sm:py-6 px-4">
        <div className="lg:hidden mb-4">
          <Link href="/admin/settings">
            <Button variant="ghost" size="sm">
              <ChevronLeft className="w-4 h-4 mr-2" />
              Quay lại
            </Button>
          </Link>
        </div>

        <SettingsLayout>
          <Card>
            <CardHeader className="pb-3 sm:pb-6">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
                  <FileText className="w-5 h-5" />
                  Quản lý chính sách
                </CardTitle>
                <Badge variant="secondary" className="w-fit">
                  {policies.length} chính sách
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="space-y-4">
              {/* Loading */}
              {loading && (
                <div className="flex justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-gray-500" />
                </div>
              )}

              {/* Form */}
              {showForm && !loading && (
                <div className="border rounded-lg p-4 bg-gray-50 space-y-4">
                  <div className="flex justify-between items-center">
                    <h3 className="font-semibold text-base sm:text-lg">
                      {editingId ? "Chỉnh sửa chính sách" : "Thêm chính sách mới"}
                    </h3>
                    <Button variant="ghost" size="sm" onClick={handleCancel}>
                      <X className="w-4 h-4" />
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Tiêu đề <span className="text-red-500">*</span>
                      </label>
                      <Input
                        value={formData.title}
                        onChange={(e) => handleTitleChange(e.target.value)}
                        placeholder="VD: Chính sách bảo hành"
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">Đường dẫn (Slug)</label>
                      <Input
                        value={formData.slug}
                        onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                        placeholder="tu-dong-tao"
                      />
                      <p className="text-xs text-gray-500">Tự động tạo từ tiêu đề</p>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium">
                        Nội dung <span className="text-red-500">*</span>
                      </label>
                      <Textarea
                        value={formData.content}
                        onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                        rows={12}
                        placeholder="Nhập nội dung (hỗ trợ Markdown)..."
                        className="font-mono text-sm resize-none"
                      />
                    </div>

                    <div className="flex items-center gap-3 p-3 bg-white rounded-lg border">
                      <input
                        type="checkbox"
                        id="active"
                        checked={formData.is_active}
                        onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                        className="w-4 h-4 rounded"
                      />
                      <label htmlFor="active" className="cursor-pointer text-sm">
                        Kích hoạt chính sách này
                      </label>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleSubmit} disabled={saving}>
                      {saving ? (
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      ) : (
                        <Save className="w-4 h-4 mr-2" />
                      )}
                      {editingId ? "Cập nhật" : "Thêm mới"}
                    </Button>
                    <Button variant="outline" onClick={handleCancel}>
                      Hủy
                    </Button>
                  </div>
                </div>
              )}

              {/* Add Button */}
              {!showForm && !loading && (
                <Button variant="outline" onClick={() => setShowForm(true)} className="w-full">
                  <Plus className="w-4 h-4 mr-2" />
                  Thêm chính sách mới
                </Button>
              )}

              <Separator />

              {/* List */}
              {!loading && policies.length === 0 && (
                <div className="text-center py-12 text-gray-500">
                  <FileText className="w-12 h-12 mx-auto mb-3 text-gray-300" />
                  <p>Chưa có chính sách nào</p>
                </div>
              )}

              {!loading && policies.map((policy, index) => (
                <div
                  key={policy.policy_id}
                  className="flex items-start gap-3 p-4 border rounded-lg hover:bg-gray-50"
                >
                  {/* Order - Mobile */}
                  <div className="sm:hidden">
                    <Badge variant="outline">#{policy.order}</Badge>
                  </div>

                  {/* Order - Desktop */}
                  <div className="hidden sm:flex flex-col items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMove(policy.policy_id, "up")}
                      disabled={index === 0}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronUp className="w-4 h-4" />
                    </Button>
                    <span className="text-xs font-medium text-gray-600">#{policy.order}</span>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleMove(policy.policy_id, "down")}
                      disabled={index === policies.length - 1}
                      className="h-7 w-7 p-0"
                    >
                      <ChevronDown className="w-4 h-4" />
                    </Button>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    <div className="flex justify-between items-start mb-2">
                      <div>
                        <h4 className="font-medium truncate">{policy.title}</h4>
                        <p className="text-sm text-gray-500">/{policy.slug || "chua-co-slug"}</p>
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 line-clamp-2">
                      {policy.content.substring(0, 120)}...
                    </p>
                    <p className="text-xs text-gray-400 mt-2">
                      Cập nhật: {policy.updated_at?.split("T")[0] || "N/A"}
                    </p>
                    <Badge variant={policy.is_active ? "default" : "secondary"}>
                        {policy.is_active ? "Bật" : "Tắt"}
                      </Badge>
                  </div>

                  {/* Actions Desktop */}
                  <div className="hidden sm:flex items-center gap-1">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="ghost" size="sm" onClick={() => setViewingPolicy(policy)}>
                          <Eye className="w-4 h-4" />
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
                        <DialogHeader>
                          <DialogTitle>{policy.title}</DialogTitle>
                        </DialogHeader>
                        <div className="mt-4 prose prose-sm max-w-none whitespace-pre-wrap">
                          {policy.content}
                        </div>
                      </DialogContent>
                    </Dialog>

                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleToggle(policy.policy_id, policy.is_active)}
                    >
                      <ToggleRight className={`w-4 h-4 ${policy.is_active ? "text-green-600" : "text-gray-400"}`} />
                    </Button>

                    <Button variant="ghost" size="sm" onClick={() => handleEdit(policy)}>
                      <Edit className="w-4 h-4" />
                    </Button>

                    <DeleteConfirmDialog policy={policy} />
                  </div>

                  {/* Actions Mobile */}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" className="sm:hidden">
                        <MoreVertical className="w-4 h-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <Dialog>
                        <DialogTrigger asChild>
                          <DropdownMenuItem onSelect={(e) => e.preventDefault()}>
                            <Eye className="w-4 h-4 mr-2" /> Xem
                          </DropdownMenuItem>
                        </DialogTrigger>
                        <DialogContent className="max-w-[95vw]">
                          <DialogHeader>
                            <DialogTitle className="text-base">{policy.title}</DialogTitle>
                          </DialogHeader>
                          <div className="prose prose-sm whitespace-pre-wrap text-xs">
                            {policy.content}
                          </div>
                        </DialogContent>
                      </Dialog>

                      <DropdownMenuItem onClick={() => handleToggle(policy.policy_id, policy.is_active)}>
                        <ToggleRight className="w-4 h-4 mr-2" />
                        {policy.is_active ? "Tắt" : "Bật"}
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      <DropdownMenuItem onClick={() => handleMove(policy.policy_id, "up")} disabled={index === 0}>
                        <ChevronUp className="w-4 h-4 mr-2" /> Lên
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => handleMove(policy.policy_id, "down")} disabled={index === policies.length - 1}>
                        <ChevronDown className="w-4 h-4 mr-2" /> Xuống
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      <DropdownMenuItem onClick={() => handleEdit(policy)}>
                        <Edit className="w-4 h-4 mr-2" /> Sửa
                      </DropdownMenuItem>

                      <DeleteMenuItem policy={policy} />
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              ))}
            </CardContent>
          </Card>
        </SettingsLayout>
      </div>
    </AdminLayout>
  );
}