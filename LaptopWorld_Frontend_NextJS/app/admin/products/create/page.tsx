import { AdminLayout } from "@/components/admin/AdminLayout";
import { ProductForm } from "@/components/admin/ProductForm";

const ProductCreate = () => {
  return (
    <AdminLayout>
      <ProductForm mode="create" />
    </AdminLayout>
  );
};

export default ProductCreate;
