import ProductCard from "@/components/products/ProductCard";

export default function ProductGrid({ products = [] }) {
  if (!products.length) {
    return <p className="text-sm shopping-muted">No products match your search.</p>;
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4 2xl:grid-cols-5">
      {products.map((product) => (
        <ProductCard key={product.id} product={product} />
      ))}
    </div>
  );
}
