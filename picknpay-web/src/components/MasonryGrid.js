import MasonryCard from "./MasonryCard";

export default function MasonryGrid({ items = [], className = "", renderItem }) {
  return (
    <div className={`columns-1 gap-3 min-[520px]:columns-2 xl:columns-3 ${className}`}>
      {items.map((item, index) => (
        <div key={item.id ?? item.key ?? item.name ?? index} className="mb-3 break-inside-avoid">
          {renderItem ? renderItem(item, index) : (
            <MasonryCard
              imageSrc={item.imageSrc}
              imageAlt={item.imageAlt}
              title={item.title}
              subtitle={item.subtitle}
              href={item.href}
              size={item.size === "wide" ? "medium" : item.size}
            />
          )}
        </div>
      ))}
    </div>
  );
}
