import { db } from "@/lib/db";
import { SiteHeader } from "@/components/site-header";
import { BannerCarousel } from "@/components/banner-carousel";
import { ProductCard } from "@/components/product-card";
import { ArrowRight, Star, Layers, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import Image from "next/image";

export const dynamic = 'force-dynamic';

interface CategoryMeta {
  icon: string;
  desc: string;
  bg: string;
  border: string;
  tag: string;
}

const CATEGORY_META: Record<string, CategoryMeta> = {
  "Escolar": {
    icon: "🎒",
    desc: "Mochilas, carpetas, repuestos y cartucheras",
    bg: "from-amber-500/10 via-amber-500/5 to-transparent",
    border: "border-amber-200/80 hover:border-[#facc15]",
    tag: "Vuelta al cole",
  },
  "Escritura": {
    icon: "✏️",
    desc: "Bolígrafos, microfibras, lápices y marcadores",
    bg: "from-blue-500/10 via-blue-500/5 to-transparent",
    border: "border-blue-200/80 hover:border-blue-400",
    tag: "Imprescindibles",
  },
  "Papelería": {
    icon: "📄",
    desc: "Resmas, cuadernos, blocs y cartulinas",
    bg: "from-emerald-500/10 via-emerald-500/5 to-transparent",
    border: "border-emerald-200/80 hover:border-emerald-400",
    tag: "Calidad superior",
  },
  "Oficina": {
    icon: "💼",
    desc: "Biblioratos, abrochadoras y archivo",
    bg: "from-slate-500/10 via-slate-500/5 to-transparent",
    border: "border-slate-200/80 hover:border-slate-400",
    tag: "Empresas y comercios",
  },
  "Arte": {
    icon: "🎨",
    desc: "Acrílicos, pinceles, bastidores y dibujo",
    bg: "from-rose-500/10 via-rose-500/5 to-transparent",
    border: "border-rose-200/80 hover:border-rose-400",
    tag: "Creatividad pura",
  },
  "Informática": {
    icon: "💻",
    desc: "Periféricos, tintas, cables y accesorios",
    bg: "from-purple-500/10 via-purple-500/5 to-transparent",
    border: "border-purple-200/80 hover:border-purple-400",
    tag: "Tecnología",
  },
  "Accesorios": {
    icon: "✨",
    desc: "Tijeras, reglas, adhesivos y complementos",
    bg: "from-yellow-500/10 via-yellow-500/5 to-transparent",
    border: "border-yellow-200/80 hover:border-[#facc15]",
    tag: "Prácticos y útiles",
  },
};

export default async function Home() {
  const [banners, products] = await Promise.all([
    db.getBanners(),
    db.getProducts(),
  ]);

  const activeProducts = products.filter((p) => p.active);

  // Count products by category
  const categoryCounts: Record<string, number> = {};
  activeProducts.forEach((p) => {
    if (p.category) {
      categoryCounts[p.category] = (categoryCounts[p.category] || 0) + 1;
    }
  });

  // Unique categories existing in DB + common stationery categories
  const existingCategories = Object.keys(categoryCounts);
  const defaultCategories = ["Escolar", "Escritura", "Papelería", "Oficina", "Arte", "Accesorios"];
  const displayCategories = Array.from(new Set([...existingCategories, ...defaultCategories])).slice(0, 6);

  // Featured products (up to 8, in-stock prioritized)
  const featuredProducts = [...activeProducts]
    .sort((a, b) => (b.stock > 0 ? 1 : 0) - (a.stock > 0 ? 1 : 0))
    .slice(0, 8);

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />

      <BannerCarousel initialBanners={banners} />

      <main className="container pb-12 md:pb-20 space-y-16 md:space-y-24">
        {/* Trust & Value Proposition Bar */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 md:p-6 bg-zinc-50/80 rounded-3xl border border-zinc-200/70 shadow-sm -mt-4 relative z-10">
          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm border border-zinc-100 hover:border-[#facc15] transition-colors">
            <div className="h-12 w-12 rounded-xl bg-amber-50 flex items-center justify-center text-2xl flex-shrink-0 shadow-inner">
              🚚
            </div>
            <div>
              <h4 className="font-black text-[#122241] text-sm uppercase tracking-wide">Envíos y Retiros</h4>
              <p className="text-xs text-[#122241]/70 font-medium">Entregas ágiles y coordinadas a tu medida.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm border border-zinc-100 hover:border-[#facc15] transition-colors">
            <div className="h-12 w-12 rounded-xl bg-blue-50 flex items-center justify-center text-2xl flex-shrink-0 shadow-inner">
              🏷️
            </div>
            <div>
              <h4 className="font-black text-[#122241] text-sm uppercase tracking-wide">Precios Mayoristas</h4>
              <p className="text-xs text-[#122241]/70 font-medium">Beneficios exclusivos para clientes registrados.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm border border-zinc-100 hover:border-[#facc15] transition-colors">
            <div className="h-12 w-12 rounded-xl bg-emerald-50 flex items-center justify-center text-2xl flex-shrink-0 shadow-inner">
              💬
            </div>
            <div>
              <h4 className="font-black text-[#122241] text-sm uppercase tracking-wide">Atención WhatsApp</h4>
              <p className="text-xs text-[#122241]/70 font-medium">Asesoramiento directo para tus listas y dudas.</p>
            </div>
          </div>

          <div className="flex items-center gap-4 p-4 rounded-2xl bg-white shadow-sm border border-zinc-100 hover:border-[#facc15] transition-colors">
            <div className="h-12 w-12 rounded-xl bg-yellow-50 flex items-center justify-center text-2xl flex-shrink-0 shadow-inner">
              🦖
            </div>
            <div>
              <h4 className="font-black text-[#122241] text-sm uppercase tracking-wide">Garantía Rexy</h4>
              <p className="text-xs text-[#122241]/70 font-medium">Calidad asegurada en cada artículo que elijas.</p>
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categorias" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#122241]/5 text-[#122241] text-xs font-black uppercase tracking-wider">
                <Layers className="h-3.5 w-3.5 text-[#122241]" />
                Explorá por Sector
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-[#122241] uppercase tracking-tight">
                Categorías Populares
              </h2>
              <p className="text-[#122241]/70 font-medium">
                Encontrá rápidamente lo que necesitás para el colegio, oficina o tu hogar.
              </p>
            </div>

            <Link
              href="/catalog"
              className="inline-flex items-center text-sm font-black text-[#122241] hover:text-[#facc15] group transition-colors"
            >
              Ver todas las categorías
              <ChevronRight className="ml-1 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {displayCategories.map((catName) => {
              const meta = CATEGORY_META[catName] || {
                icon: "📦",
                desc: "Variedad de artículos seleccionados con calidad Rexy.",
                bg: "from-zinc-500/10 via-zinc-500/5 to-transparent",
                border: "border-zinc-200 hover:border-[#facc15]",
                tag: "Destacado",
              };
              const count = categoryCounts[catName] || 0;

              return (
                <Link
                  key={catName}
                  href={`/catalog?category=${encodeURIComponent(catName)}`}
                  className={`group relative flex flex-col justify-between p-6 rounded-3xl border bg-gradient-to-br ${meta.bg} bg-white shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-1 overflow-hidden ${meta.border}`}
                >
                  <div className="flex items-start justify-between gap-4">
                    <div className="h-16 w-16 rounded-2xl bg-white shadow-md border border-zinc-100 flex items-center justify-center text-3xl group-hover:scale-110 transition-transform flex-shrink-0">
                      {meta.icon}
                    </div>
                    <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full bg-[#122241] text-[#facc15] shadow-sm">
                      {meta.tag}
                    </span>
                  </div>

                  <div className="mt-6 space-y-2">
                    <h3 className="text-xl font-black text-[#122241] group-hover:text-[#122241] transition-colors">
                      {catName}
                    </h3>
                    <p className="text-xs text-[#122241]/70 font-medium leading-relaxed">
                      {meta.desc}
                    </p>
                  </div>

                  <div className="mt-6 pt-4 border-t border-zinc-200/60 flex items-center justify-between">
                    <span className="text-xs font-bold text-[#122241]/60">
                      {count > 0 ? `${count} productos` : "Ver disponibles"}
                    </span>
                    <span className="inline-flex items-center text-xs font-black text-[#122241] group-hover:text-[#facc15] transition-colors">
                      Explorar
                      <ArrowRight className="ml-1.5 h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>

        {/* Featured Products Section */}
        <section id="destacados" className="space-y-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#facc15]/20 text-[#122241] text-xs font-black uppercase tracking-wider">
                <Star className="h-3.5 w-3.5 fill-[#facc15] text-[#122241]" />
                Los Más Pedidos
              </div>
              <h2 className="text-3xl md:text-4xl font-black text-[#122241] uppercase tracking-tight">
                Los Favoritos de Rexy 🦖
              </h2>
              <p className="text-[#122241]/70 font-medium">
                Una selección de los artículos preferidos con stock disponible para tu pedido.
              </p>
            </div>

            <Link
              href="/catalog"
              className="inline-flex items-center text-sm font-black text-[#122241] hover:text-[#facc15] group transition-colors"
            >
              Ver todo el catálogo
              <ArrowRight className="ml-1.5 h-4 w-4 group-hover:translate-x-1 transition-transform" />
            </Link>
          </div>

          {featuredProducts.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          ) : (
            <div className="text-center py-16 bg-zinc-50 rounded-3xl border border-dashed border-zinc-200">
              <p className="text-zinc-500 font-medium">No hay productos disponibles actualmente.</p>
            </div>
          )}

          <div className="pt-4 flex justify-center">
            <Link href="/catalog">
              <Button className="bg-[#122241] hover:bg-[#122241]/90 text-white font-black px-10 py-7 rounded-2xl text-xl shadow-2xl transition-all hover:scale-105 group border border-[#facc15]/30">
                Ver Catálogo Completo ({activeProducts.length} productos)
                <ArrowRight className="ml-3 h-6 w-6 text-[#facc15] group-hover:translate-x-2 transition-transform" />
              </Button>
            </Link>
          </div>
        </section>

        {/* Presentation Text Section */}
        <section className="bg-white/95 backdrop-blur-md p-8 md:p-16 rounded-[2.5rem] shadow-2xl border border-white/20 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-[#facc15]/10 rounded-full blur-3xl -mr-32 -mt-32"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-[#122241]/5 rounded-full blur-3xl -ml-24 -mb-24"></div>

          <div className="max-w-4xl mx-auto space-y-10 relative z-10">
            <div className="flex items-center gap-4">
              <div className="relative h-14 w-14 md:h-16 md:w-16 rounded-2xl overflow-hidden shadow-lg flex-shrink-0 bg-[#122241]">
                <Image
                  src="/logo.jpg"
                  alt="Logo Librería Rexy"
                  fill
                  className="object-cover"
                />
              </div>
              <h2 className="text-3xl md:text-5xl font-black text-[#122241] tracking-tight">
                Hola, somos <span className="text-[#facc15] [text-shadow:_-1px_-1px_0_#122241,1px_-1px_0_#122241,-1px_1px_0_#122241,1px_1px_0_#122241]">Librería Rexy</span>
              </h2>
            </div>

            <div className="space-y-6 text-lg md:text-xl text-[#122241]/80 leading-relaxed font-medium">
              <p>
                Un espacio pensado para quienes aman crear, estudiar, trabajar y resolver todo en un solo lugar.
                En <span className="font-bold text-[#122241]">Rexy</span> vas a encontrar artículos de librería, papelería, insumos escolares, artículos de informática y mucho más, siempre buscando <span className="text-[#122241] underline decoration-[#facc15] decoration-4 underline-offset-4">buena calidad, buenos precios</span> y soluciones prácticas para el día a día.
              </p>

              <p>
                Creamos esta tienda online para que puedas ver todo nuestro catálogo de forma simple, comprar cuando quieras y aprovechar beneficios exclusivos.
                Si te logueás, vas a acceder a precios especiales, promociones, historial de compras y novedades antes que nadie.
              </p>

              <div className="pt-4 flex flex-col items-center gap-8">
                <div className="h-0.5 w-full bg-gradient-to-r from-transparent via-[#facc15] to-transparent"></div>
                <p className="font-black text-2xl md:text-3xl text-[#122241] italic tracking-tight text-center">
                  Pasá, mirá tranquilo y hacé de Rexy tu librería de confianza.
                </p>

                <Link href="/catalog">
                  <Button className="bg-[#122241] hover:bg-[#122241]/90 text-white font-black px-12 py-8 rounded-2xl text-2xl shadow-2xl transition-all hover:scale-105 group">
                    Acceder al Catálogo
                    <ArrowRight className="ml-3 h-8 w-8 text-[#facc15] group-hover:translate-x-2 transition-transform" />
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <footer className="bg-[#122241] py-16 text-white overflow-hidden relative mt-20">
        <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
        <div className="container relative z-10 text-center space-y-6">
          <div className="flex flex-col items-center gap-4">
            <h4 className="text-2xl font-black text-[#facc15] tracking-widest uppercase">Librería Rexy</h4>
            <div className="flex gap-4">
              {/* Placeholders for social links */}
              <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#facc15] hover:text-[#122241] cursor-pointer transition-all">📸</div>
              <div className="h-10 w-10 rounded-full bg-white/10 flex items-center justify-center hover:bg-[#facc15] hover:text-[#122241] cursor-pointer transition-all">👍</div>
            </div>
          </div>
          <div className="text-zinc-400 text-sm max-w-md mx-auto">
            <p>© 2026 Librería Rexy. Todos los derechos reservados.</p>
            <p className="mt-2 text-xs">Tu socio estratégico en insumos de librería, informática y papelería.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
