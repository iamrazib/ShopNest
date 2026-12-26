
import { ShoppingBag } from "lucide-react";

export default function Footer() {

    return (
        <footer className="footer">

            <div className="container footer-content">

                <div>
                    <div className="brand">
                        <ShoppingBag size={26} />
                        <span>ShopNest</span>
                    </div>

                    <p>
                        Your everyday shopping destination.
                    </p>
                </div>

                <div>
                    <p>
                        Developed as a DevOps demonstration project.
                    </p>

                    <p>
                        © {new Date().getFullYear()} ShopNest.
                        All rights reserved.
                    </p>
                </div>

            </div>

        </footer>
    );
}
