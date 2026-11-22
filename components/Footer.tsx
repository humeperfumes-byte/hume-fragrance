import Link from "next/link";
import { getAllPublicProducts } from "@/lib/db/products";
import { DISCOVERY_SET_PATH } from "@/lib/discovery-set";
import { categoryOptions } from "@/lib/product-categories";

export default async function Footer() {
  const products = await getAllPublicProducts();

  const displayCategoryLinks = categoryOptions(products)
    .slice(0, 8)
    .map((category) => ({
      href: "/shop?filter=nature&value=" + encodeURIComponent(category.id),
      label: category.label + " Fragrances",
    }));

  const shopLinks = [
    { href: "/shop", label: "Shop All Perfumes" },
    { href: DISCOVERY_SET_PATH, label: "Discovery Set" },
    // { href: "/kit-pack", label: "15 ml kit" },
    { href: "/celebrities-favorites", label: "Celebrities' Favorites" },
  ];

  const giftingLinks = [
    { href: "/corporate-gifting", label: "Corporate Gifting" },
    { href: "/wedding-gifts", label: "Wedding Gifts" },
    { href: "/raksha-bandhan-gifts", label: "Raksha Bandhan Gifts" },
    { href: "/diwali-gifts", label: "Diwali Gifts" },
    { href: "/holi-gifts", label: "Holi Gifts" },
    { href: "/new-years-gifts", label: "New Year's Gifts" },
    { href: "/christmas-gifts", label: "Christmas Gifts" },
  ];

  const spacesLinks = [
    { href: "/spaces", label: "HUME Spaces" },
    { href: "/spaces/home", label: "For the Home" },
    { href: "/spaces/for-business", label: "For Business" },
    { href: "/spaces/scent-machines", label: "Scent Machines" },
    { href: "/spaces/reed-diffusers", label: "Reed Diffusers" },
    { href: "/spaces/signature-scent-studio", label: "Signature Scent Studio" },
    { href: "/spaces/selector", label: "Plan My Space" },
  ];

  const discoverLinks = [
    { href: "/perfume-beginners", label: "Your First Perfume" },
    { href: "/fragrance-guides", label: "Fragrance Guides Hub" },
    { href: "/blog", label: "Journal" },
    { href: "/scent-quiz", label: "Pick Your Perfume" },
    { href: "/alternatives/creed-aventus", label: "Perfume Alternatives" },
    { href: "/alternatives/ombre-nomade", label: "Oud Alternatives" },
  ];

  const companyLinks = [
    { href: "/#about", label: "About HUME" },
    { href: "/#craft", label: "Our Craft" },
    { href: "/#collection", label: "Best Sellers" },
    { href: "/account", label: "My Account" },
    { href: "/track-order", label: "Track Order" },
    { href: "/shipping-policy", label: "Shipping Policy" },
    { href: "/return-refund-policy", label: "Returns & Refunds" },
    { href: "/privacy-policy", label: "Privacy Policy" },
    { href: "/terms", label: "Terms" },
    { href: "/contact", label: "Contact" },
    { href: "/sitemap.xml", label: "Sitemap" },
  ];

  return (
    <footer
      id="contact"
      className="py-16 md:py-24 bg-primary text-primary-foreground"
    >
      <div className="container-luxury">
        <div className="grid grid-cols-2 md:grid-cols-8 gap-10 mb-16">
          <div className="col-span-2">
            <Link href="/" className="flex items-baseline gap-1 mb-5">
              <span className="font-serif text-2xl md:text-3xl font-light tracking-widest">
                HUME
              </span>
              <span className="text-caption opacity-60">FRAGRANCE</span>
            </Link>
            <p className="text-body opacity-70 max-w-sm">
                Extrait de Parfum with 30–40% perfume oil. Inspired fragrances
                crafted for modern luxury and signature presence.
            </p>
            <div className="space-y-2 text-body opacity-70 mt-5">
              <p>hello@humefragrance.com</p>
              <p>WhatsApp: 9559024822</p>
              <p>Kannauj, India&apos;s City of Scent</p>
            </div>
            <div className="mt-5 flex flex-wrap gap-3">
              <a
                href="https://wa.me/919559024822"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center rounded-md bg-[#25D366] px-4 text-xs font-medium text-white hover:bg-[#20c15a] transition-colors"
              >
                Queries on WhatsApp
              </a>
              <a
                href="https://www.instagram.com/hume.perfume/"
                target="_blank"
                rel="noreferrer"
                className="inline-flex h-10 items-center justify-center rounded-md border border-primary-foreground/20 bg-white/90 px-4 text-xs font-medium text-black hover:bg-white transition-colors"
              >
                Follow on Instagram
              </a>
            </div>
          </div>

          <div>
            <h4 className="text-caption mb-5">Shop</h4>
            <nav className="flex flex-col gap-2.5">
              {shopLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 className="text-caption mb-5">Gifting</h4>
            <nav className="flex flex-col gap-2.5">
              {giftingLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 className="text-caption mb-5">Spaces</h4>
            <nav className="flex flex-col gap-2.5">
              {spacesLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 className="text-caption mb-5">Categories</h4>
            <nav className="flex flex-col gap-2.5">
              {displayCategoryLinks.map((link, idx) => (
                <Link
                  key={`${link.href}-${idx}`}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 className="text-caption mb-5">Discover</h4>
            <nav className="flex flex-col gap-2.5">
              {discoverLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>

          <div>
            <h4 className="text-caption mb-5">Company</h4>
            <nav className="flex flex-col gap-2.5">
              {companyLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className="text-body opacity-70 hover:opacity-100 transition-opacity"
                >
                  {link.label}
                </Link>
              ))}
            </nav>
          </div>
        </div>

        <div className="pt-8 border-t border-primary-foreground/10 flex flex-col md:flex-row justify-between items-center gap-4">
          <p className="text-caption opacity-50">
            © 2026 HUME Fragrance. All rights reserved.
          </p>
          <div className="flex max-w-full flex-wrap justify-center gap-x-5 gap-y-3">
            <Link
              href="/shop"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Shop
            </Link>
            <Link
              href="/blog"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Blog
            </Link>
            <Link
              href="/track-order"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Track Order
            </Link>
            <Link
              href="/account"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Account
            </Link>
            <Link
              href="/shipping-policy"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Shipping
            </Link>
            <Link
              href="/return-refund-policy"
              className="text-caption opacity-50 hover:opacity-100 transition-opacity"
            >
              Returns
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
