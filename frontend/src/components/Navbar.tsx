
import { ShoppingBag, ShoppingCart } from "lucide-react";

interface NavbarProps {
    totalItems: number;
    onCartClick: () => void;
}

export default function Navbar({
    totalItems,
    onCartClick
}: NavbarProps) {

    return (
        <header className="navbar">
            <div className="container navbar-content">

                <a href="#" className="brand">
                    <ShoppingBag size={30} />
                    <span>ShopNest</span>
                </a>

                <nav className="nav-links">
                    <a href="#">Home</a>
                    <a href="#products">Products</a>
                </nav>

                <button
                    className="cart-button"
                    onClick={onCartClick}
                    aria-label={`Shopping cart, ${totalItems} items`}
                >
                    <ShoppingCart size={22} />

                    <span>Cart</span>

                    <span className="cart-count">
                        {totalItems}
                    </span>
                </button>

            </div>
        </header>
    );
}
