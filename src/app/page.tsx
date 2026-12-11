import Header from "@/components/ui/Header";
import Hero from "@/components/hero/Hero";
import Services from "@/components/sections/Services";
import Insurance from "@/components/sections/Insurance";
import Hall from "@/components/sections/Hall";
import Location from "@/components/sections/Location";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo">
        <Hero />
        <Services />
        <Insurance />
        <Hall />
        <Location />
      </main>
      <Footer />
    </>
  );
}
