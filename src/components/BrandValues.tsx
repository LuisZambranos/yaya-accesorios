import { Feather, Gem, Gift, ShieldCheck } from "lucide-react";
import { Reveal } from "@/components/ui/Reveal";

const PILLARS = [
  {
    icon: Gem,
    title: "Diseños únicos",
    description:
      "Selección cuidada en pequeñas cantidades para destacar con sutileza.",
  },
  {
    icon: ShieldCheck,
    title: "Alta calidad",
    description:
      "Baño de oro 18k y Plata 925 elegidos por su brillo y durabilidad.",
  },
  {
    icon: Feather,
    title: "Livianos y cómodos",
    description: "Pensados para acompañarte todo el día sin molestias.",
  },
  {
    icon: Gift,
    title: "El regalo perfecto",
    description: "Listos para sorprender en cualquier ocasión especial.",
  },
];

export function BrandValues() {
  return (
    <section
      id="nosotros"
      className="mx-auto max-w-7xl px-5 py-12 md:px-8 md:py-20"
    >
      <Reveal className="rounded-4xl bg-yaya-surface px-6 py-10 md:px-12 md:py-14">
        <div className="max-w-xl">
          <p className="text-xs font-medium uppercase tracking-[0.22em] text-yaya-gold">
            Nuestra esencia
          </p>
          <h2 className="mt-2 font-serif text-3xl font-medium text-yaya-wine md:text-4xl">
            Joyas que realzan tu estilo, todos los días.
          </h2>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, index) => {
            const Icon = pillar.icon;
            return (
              <Reveal
                key={pillar.title}
                delay={index * 80}
                className="yaya-hover-lift rounded-3xl bg-yaya-white/80 p-6"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-full bg-yaya-surface text-yaya-accent">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-serif text-xl font-medium text-yaya-wine">
                  {pillar.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-yaya-muted">
                  {pillar.description}
                </p>
              </Reveal>
            );
          })}
        </div>
      </Reveal>
    </section>
  );
}
