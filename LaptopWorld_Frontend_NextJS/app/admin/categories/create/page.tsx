import { AdminLayout } from "@/components/admin/AdminLayout";
import { CategoryForm } from "@/components/admin/CategoryForm";

const CategoryCreate = () => {
  return (
    <AdminLayout>
      <CategoryForm mode="create" />
    </AdminLayout>
  );
};

export default CategoryCreate;
