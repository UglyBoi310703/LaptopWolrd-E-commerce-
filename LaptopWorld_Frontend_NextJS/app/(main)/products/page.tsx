"use client";

import { Suspense } from "react";
import ProductListing from "./ProductListing";

function ProductListingWrapper() {
  return <ProductListing />;
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ProductListingWrapper />
    </Suspense>
  );
}


























