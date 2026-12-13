import { BrandValues } from "@/components/BrandValues";
import { CatalogSection } from "@/components/CatalogSection";
import { Footer } from "@/components/Footer";
import { HeroSection } from "@/components/HeroSection";
import { Navbar } from "@/components/Navbar";
import { fetchStoreData } from "@/lib/catalog";

// ISR: se actualiza cada 60s o de inmediato al guardar cambios desde /admin
export const revalidate = 60;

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
