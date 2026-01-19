#!/bin/bash

# Create Next.js App Router structure from React Router pages

echo "Creating Next.js App Router structure..."

# Helper function to create page wrapper
create_page_wrapper() {
  local route=$1
  local component=$2
  local dir="app/$route"

  mkdir -p "$dir"
  cat > "$dir/page.tsx" <<EOF
import ${component}Client from "@/pages/${component}";

export default function ${component}Page() {
  return <${component}Client />;
}
EOF
  echo "✓ Created $dir/page.tsx"
}

# Customer pages
create_page_wrapper "about" "About"
create_page_wrapper "contact" "Contact"
create_page_wrapper "wishlist" "Wishlist"
create_page_wrapper "cart" "Cart"
create_page_wrapper "checkout" "Checkout"
create_page_wrapper "signup" "SignUp"
create_page_wrapper "login" "SignUp"  # Login uses SignUp component
create_page_wrapper "category" "Category"
create_page_wrapper "orders" "Orders"
create_page_wrapper "notifications" "Notifications"

# Account pages
mkdir -p app/account
create_page_wrapper "account" "Account"
mkdir -p app/account/profile
cat > app/account/profile/page.tsx <<EOF
import AccountProfileClient from "@/pages/AccountProfile";

export default function AccountProfilePage() {
  return <AccountProfileClient />;
}
EOF

mkdir -p app/account/addresses
cat > app/account/addresses/page.tsx <<EOF
import AccountAddressesClient from "@/pages/AccountAddresses";

export default function AccountAddressesPage() {
  return <AccountAddressesClient />;
}
EOF

mkdir -p app/account/orders
cat > app/account/orders/page.tsx <<EOF
import AccountOrdersClient from "@/pages/AccountOrders";

export default function AccountOrdersPage() {
  return <AccountOrdersClient />;
}
EOF

mkdir -p app/account/change-password
cat > app/account/change-password/page.tsx <<EOF
import AccountChangePasswordClient from "@/pages/AccountChangePassword";

export default function AccountChangePasswordPage() {
  return <AccountChangePasswordClient />;
}
EOF

# Dynamic routes
mkdir -p "app/product/[id]"
cat > "app/product/[id]/page.tsx" <<EOF
import ProductDetailClient from "@/pages/ProductDetail";

export default function ProductDetailPage() {
  return <ProductDetailClient />;
}
EOF

mkdir -p "app/orders/[id]"
cat > "app/orders/[id]/page.tsx" <<EOF
import OrderDetailClient from "@/pages/OrderDetail";

export default function OrderDetailPage() {
  return <OrderDetailClient />;
}
EOF

# Admin pages
mkdir -p app/admin
cat > app/admin/page.tsx <<EOF
import DashboardClient from "@/pages/admin/Dashboard";

export default function AdminDashboardPage() {
  return <DashboardClient />;
}
EOF

# Admin sub-routes
declare -a admin_routes=("products" "categories" "orders" "customers" "flash-sale" "inventory" "settings" "notifications")

for route in "${admin_routes[@]}"; do
  mkdir -p "app/admin/$route"
  component_name=$(echo "$route" | sed 's/-/ /g' | awk '{for(i=1;i<=NF;i++) $i=toupper(substr($i,1,1)) tolower(substr($i,2));}1' | sed 's/ //g')

  cat > "app/admin/$route/page.tsx" <<EOF
import ${component_name}Client from "@/pages/admin/${component_name}";

export default function Admin${component_name}Page() {
  return <${component_name}Client />;
}
EOF
  echo "✓ Created app/admin/$route/page.tsx"
done

# Admin dynamic routes
mkdir -p "app/admin/products/[id]"
cat > "app/admin/products/[id]/page.tsx" <<EOF
import ProductDetailClient from "@/pages/admin/ProductDetail";

export default function AdminProductDetailPage() {
  return <ProductDetailClient />;
}
EOF

mkdir -p "app/admin/products/[id]/edit"
cat > "app/admin/products/[id]/edit/page.tsx" <<EOF
import ProductEditClient from "@/pages/admin/ProductEdit";

export default function AdminProductEditPage() {
  return <ProductEditClient />;
}
EOF

mkdir -p "app/admin/products/create"
cat > "app/admin/products/create/page.tsx" <<EOF
import ProductCreateClient from "@/pages/admin/ProductCreate";

export default function AdminProductCreatePage() {
  return <ProductCreateClient />;
}
EOF

# Similar for categories
mkdir -p "app/admin/categories/[id]"
cat > "app/admin/categories/[id]/page.tsx" <<EOF
import CategoryDetailClient from "@/pages/admin/CategoryDetail";

export default function AdminCategoryDetailPage() {
  return <CategoryDetailClient />;
}
EOF

mkdir -p "app/admin/categories/[id]/edit"
cat > "app/admin/categories/[id]/edit/page.tsx" <<EOF
import CategoryEditClient from "@/pages/admin/CategoryEdit";

export default function AdminCategoryEditPage() {
  return <CategoryEditClient />;
}
EOF

mkdir -p "app/admin/categories/create"
cat > "app/admin/categories/create/page.tsx" <<EOF
import CategoryCreateClient from "@/pages/admin/CategoryCreate";

export default function AdminCategoryCreatePage() {
  return <CategoryCreateClient />;
}
EOF

# Flash sale routes
mkdir -p "app/admin/flash-sale/[id]"
cat > "app/admin/flash-sale/[id]/page.tsx" <<EOF
import FlashSaleDetailClient from "@/pages/admin/FlashSaleDetail";

export default function AdminFlashSaleDetailPage() {
  return <FlashSaleDetailClient />;
}
EOF

mkdir -p "app/admin/flash-sale/[id]/edit"
cat > "app/admin/flash-sale/[id]/edit/page.tsx" <<EOF
import FlashSaleEditClient from "@/pages/admin/FlashSaleEdit";

export default function AdminFlashSaleEditPage() {
  return <FlashSaleEditClient />;
}
EOF

mkdir -p "app/admin/flash-sale/create"
cat > "app/admin/flash-sale/create/page.tsx" <<EOF
import FlashSaleCreateClient from "@/pages/admin/FlashSaleCreate";

export default function AdminFlashSaleCreatePage() {
  return <FlashSaleCreateClient />;
}
EOF

# Admin orders and customers detail
mkdir -p "app/admin/orders/[id]"
cat > "app/admin/orders/[id]/page.tsx" <<EOF
import OrderDetailClient from "@/pages/admin/OrderDetail";

export default function AdminOrderDetailPage() {
  return <OrderDetailClient />;
}
EOF

mkdir -p "app/admin/customers/[id]"
cat > "app/admin/customers/[id]/page.tsx" <<EOF
import CustomerDetailClient from "@/pages/admin/CustomerDetail";

export default function AdminCustomerDetailPage() {
  return <CustomerDetailClient />;
}
EOF

echo "✓ All routes created successfully!"
