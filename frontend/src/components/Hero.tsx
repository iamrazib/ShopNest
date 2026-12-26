
import {
    ArrowRight,
    ShoppingBag,
    ShieldCheck,
    PackageCheck,
    Headset
} from "lucide-react";

export default function Hero() {

    return (
        <>
            <section className="hero">
                <div className="container hero-content">

                    <div>
                        <span className="hero-label">
                            SMART SHOPPING STARTS HERE
                        </span>

                        <h1>
                            Everything you need.
                            <br />
                            All in one place.
                        </h1>

                        <p>
                            Discover quality products at affordable
                            prices and enjoy a seamless shopping
                            experience with ShopNest.
                        </p>

                        <a
                            href="#products"
                            className="primary-button"
                        >
                            Explore products
                            <ArrowRight size={18} />
                        </a>
                    </div>

                    <div className="hero-illustration">
                        <ShoppingBag
                            size={160}
                            strokeWidth={1.2}
                        />
                    </div>

                </div>
            </section>

            <section className="benefits">
                <div className="container benefits-grid">

                    <div className="benefit">
                        <ShieldCheck />
                        <span>Secure checkout</span>
                    </div>

                    <div className="benefit">
                        <PackageCheck />
                        <span>Quality products</span>
                    </div>

                    <div className="benefit">
                        <Headset />
                        <span>Customer support</span>
                    </div>

                </div>
            </section>
        </>
    );
}
