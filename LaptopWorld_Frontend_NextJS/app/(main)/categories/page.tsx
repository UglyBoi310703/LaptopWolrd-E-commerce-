"use client";

import React, { Suspense } from "react";
import ProductListing from "@/app/(main)/products/ProductListing";

function ProductListingWrapper() {
  // No initial category slug means "Tất cả" (All) is selected
  return <ProductListing initialCategorySlug={null} />;
}

export default function CategoriesPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProductListingWrapper />
    </Suspense>
  );
}
