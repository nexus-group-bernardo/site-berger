import Header from "@/components/ui/Header";
import SmoothScroll from "@/components/ui/SmoothScroll";
import WhatsAppFab from "@/components/ui/WhatsAppFab";
import DentHero from "@/components/hero/DentHero";
import Services from "@/components/sections/Services";
import DayAtBerger from "@/components/sections/DayAtBerger";
import Exploded from "@/components/sections/Exploded";
import WhereItHurts from "@/components/sections/WhereItHurts";
import Insurance from "@/components/sections/Insurance";
import Hall from "@/components/sections/Hall";
import Location from "@/components/sections/Location";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <SmoothScroll />
      <Header />
      <main id="conteudo">
        <DentHero />
        <Services />
        <DayAtBerger />
        <Exploded />
        <WhereItHurts />
        <Insurance />
        <Hall />
        <Location />
      </main>
      <Footer />
      <WhatsAppFab />
    </>
  );
}
