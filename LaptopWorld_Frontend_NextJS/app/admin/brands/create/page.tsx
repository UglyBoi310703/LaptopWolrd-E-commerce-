import { AdminLayout } from "@/components/admin/AdminLayout";
import { BrandForm } from "@/components/admin/BrandForm";


const BrandCreate = () => {
  return (
    <AdminLayout>
      <BrandForm mode="create" />
    </AdminLayout>
  );
};

export default BrandCreate;
