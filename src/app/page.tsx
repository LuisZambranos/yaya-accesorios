
import { BrandValues } from "@/components/BrandValues";
import { CatalogSection } from "@/components/CatalogSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { MOCK_CATEGORIES, MOCK_PRODUCTS } from "@/data/mockProducts";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-yaya-bg text-yaya-wine">
      <Navbar />
      <main>
        <HeroSection products={MOCK_PRODUCTS} />
        <CatalogSection categories={MOCK_CATEGORIES} products={MOCK_PRODUCTS} />
        <BrandValues />
      </main>
      <Footer />
    </div>
  );
}
