"use client";

import React from "react";
import ProductListing from "@/app/(main)/products/ProductListing";


export default function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = React.use(params);
  return <ProductListing initialCategorySlug={slug} />;
}






