import Header from "@/components/ui/Header";
import Showcase from "@/components/showcase/Showcase";
import Insurance from "@/components/sections/Insurance";
import Hall from "@/components/sections/Hall";
import Location from "@/components/sections/Location";
import Footer from "@/components/sections/Footer";

export default function Home() {
  return (
    <>
      <Header />
      <main id="conteudo">
        <Showcase />
        <Insurance />
        <Hall />
        <Location />
      </main>
      <Footer />
    </>
  );
}
