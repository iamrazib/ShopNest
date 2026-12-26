
import {
    useState,
    useEffect,
    useCallback
} from "react";

import {
    LoaderCircle,
    PackageSearch
} from "lucide-react";

import Navbar from "../components/Navbar";
import Hero from "../components/Hero";
import ProductCard from "../components/ProductCard";
import ProductFilter from "../components/ProductFilter";
import Cart from "../components/Cart";
import Checkout from "../components/Checkout";
import OrderConfirmation from "../components/OrderConfirmation";
import Footer from "../components/Footer";

import { useCart } from "../hooks/useCart";
import { getProducts } from "../services/api";

import type {
    Product,
    Order
} from "../types";

type ActivePanel =
    | "none"
    | "cart"
    | "checkout"
    | "confirmation";

export default function Home() {

    const [products, setProducts] =
        useState<Product[]>([]);

    const [search, setSearch] =
        useState("");

    const [category, setCategory] =
        useState("All");

    const [loading, setLoading] =
        useState(true);

    const [error, setError] =
        useState("");

    const [activePanel, setActivePanel] =
        useState<ActivePanel>("none");

    const [completedOrder, setCompletedOrder] =
        useState<Order | null>(null);

    const cart = useCart();

    const loadProducts = useCallback(async () => {

        setLoading(true);
        setError("");

        try {

            const response = await getProducts();

            setProducts(response.data);

        } catch (err) {

            setError(
                err instanceof Error
                    ? err.message
                    : "Unable to load products."
            );

        } finally {

            setLoading(false);

        }

    }, []);

    useEffect(() => {

        let cancelled = false;

        async function initializeProducts() {
            try {
                const response = await getProducts();

                if (!cancelled) {
                    setProducts(response.data);
                }

            } catch (err) {
                if (!cancelled) {
                    setError(
                        err instanceof Error
                            ? err.message
                            : "Unable to load products."
                    );
                }

            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }

        }

        void initializeProducts();

        return () => {
            cancelled = true;
        };

    }, []);

    useEffect(() => {

        const previousOverflow =
            document.body.style.overflow;

        if (activePanel !== "none") {
            document.body.style.overflow = "hidden";
        }

        return () => {
            document.body.style.overflow =
                previousOverflow;
        };

    }, [activePanel]);

    const categories = [
        "All",
        ...Array.from(
            new Set(
                products.map(product => product.category)
            )
        ).sort()
    ];

    const filteredProducts = products.filter(product => {

        const matchesCategory =
            category === "All" ||
            product.category === category;

        const matchesSearch =
            product.name
                .toLowerCase()
                .includes(search.trim().toLowerCase());

        return matchesCategory && matchesSearch;

    });

    function handleOrderSuccess(order: Order) {

        setCompletedOrder(order);

        cart.clearCart();

        setActivePanel("confirmation");

        void loadProducts();
    }

    return (
        <>

            <Navbar
                totalItems={cart.totalItems}
                onCartClick={() =>
                    setActivePanel("cart")
                }
            />

            <main>

                <Hero />

                <section
                    id="products"
                    className="products-section"
                >

                    <div className="container">

                        <div className="section-heading">

                            <div>
                                <h2>Explore our products</h2>

                                <p>
                                    Find something you will love.
                                </p>
                            </div>

                            <span className="product-count">
                                {filteredProducts.length} products
                            </span>

                        </div>

                        <ProductFilter
                            categories={categories}
                            selectedCategory={category}
                            search={search}
                            onCategoryChange={setCategory}
                            onSearchChange={setSearch}
                        />

                        {loading ? (

                            <div className="empty-state">

                                <LoaderCircle
                                    className="spinner"
                                    size={40}
                                />

                                <p>Loading products...</p>

                            </div>

                        ) : error ? (

                            <div className="empty-state">

                                <p
                                    className="error-message"
                                    role="alert"
                                >
                                    {error}
                                </p>

                                <button
                                    className="primary-button"
                                    onClick={() =>
                                        void loadProducts()
                                    }
                                >
                                    Try again
                                </button>

                            </div>

                        ) : filteredProducts.length === 0 ? (

                            <div className="empty-state">

                                <PackageSearch size={64} />

                                <h3>No products found</h3>

                                <p>
                                    Try a different search or category.
                                </p>

                                <button
                                    className="primary-button"
                                    onClick={() => {
                                        setSearch("");
                                        setCategory("All");
                                    }}
                                >
                                    Clear filters
                                </button>

                            </div>

                        ) : (

                            <div className="product-grid">

                                {filteredProducts.map(product => (

                                    <ProductCard
                                        key={product.id}
                                        product={product}
                                        cartQuantity={
                                            cart.items.find(
                                                item =>
                                                    item.product.id
                                                    === product.id
                                            )?.quantity ?? 0
                                        }
                                        onAddToCart={cart.addToCart}
                                    />

                                ))}

                            </div>

                        )}

                    </div>

                </section>

            </main>

            <Footer />

            {activePanel === "cart" && (

                <Cart
                    items={cart.items}
                    totalAmount={cart.totalAmount}
                    onClose={() =>
                        setActivePanel("none")
                    }
                    onRemove={cart.removeFromCart}
                    onUpdateQuantity={cart.updateQuantity}
                    onCheckout={() =>
                        setActivePanel("checkout")
                    }
                />

            )}

            {activePanel === "checkout" && (

                <Checkout
                    items={cart.items}
                    totalAmount={cart.totalAmount}
                    onClose={() =>
                        setActivePanel("cart")
                    }
                    onSuccess={handleOrderSuccess}
                />

            )}

            {activePanel === "confirmation" &&
                completedOrder && (

                <OrderConfirmation
                    order={completedOrder}
                    onClose={() =>
                        setActivePanel("none")
                    }
                />

            )}

        </>
    );
}
