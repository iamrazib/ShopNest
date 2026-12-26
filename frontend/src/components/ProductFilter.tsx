
import { Search } from "lucide-react";

interface ProductFilterProps {
    categories: string[];
    selectedCategory: string;
    search: string;
    onCategoryChange: (category: string) => void;
    onSearchChange: (search: string) => void;
}

export default function ProductFilter({
    categories,
    selectedCategory,
    search,
    onCategoryChange,
    onSearchChange
}: ProductFilterProps) {

    return (
        <div className="product-filter">

            <div className="search-box">

                <Search size={20} />

                <input
                    type="search"
                    placeholder="Search products..."
                    aria-label="Search products"
                    value={search}
                    onChange={event =>
                        onSearchChange(event.target.value)
                    }
                />

            </div>

            <div className="category-list">

                {categories.map(category => (

                    <button
                        key={category}
                        className={
                            selectedCategory === category
                                ? "category-button active"
                                : "category-button"
                        }
                        aria-pressed={
                            selectedCategory === category
                        }
                        onClick={() =>
                            onCategoryChange(category)
                        }
                    >
                        {category}
                    </button>

                ))}

            </div>

        </div>
    );
}
