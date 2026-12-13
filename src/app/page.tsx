import { BrandValues } from "@/components/BrandValues";
import { CatalogSection } from "@/components/CatalogSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { fetchStoreData } from "@/lib/catalog";

// Render dinámico en servidor para no congelar un catálogo vacío durante el build
export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { settings, categories, products } = await fetchStoreData();

  return (
    <div className="min-h-screen bg-yaya-bg text-yaya-wine">
      <Navbar
        whatsappPhone={settings.whatsappPhone}
        storeName={settings.storeName}
        products={products}
      />
      <main>
        <HeroSection
          products={products}
          whatsappPhone={settings.whatsappPhone}
        />
        <CatalogSection
          categories={categories}
          products={products}
          whatsappPhone={settings.whatsappPhone}
        />
        <BrandValues />
      </main>
      <Footer
        storeName={settings.storeName}
        contactEmail={settings.contactEmail}
      />
    </div>
  );
}
