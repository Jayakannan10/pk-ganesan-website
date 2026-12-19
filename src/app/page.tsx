import Loader from "@/components/Loader";
import Header from "@/components/Header";
import SmoothScroll from "@/components/SmoothScroll";
import CursorLabel from "@/components/CursorLabel";
import Hero from "@/components/Hero";
import About, { TeamSection } from "@/components/About";
import Services from "@/components/Services";
import Process from "@/components/Process";
import Checklist from "@/components/Checklist";
import Contact from "@/components/Contact";
import Footer from "@/components/Footer";

export default function Page() {
  return (
    <>
      <Loader />
      <SmoothScroll />
      <CursorLabel />
      <Header />
      <main>
        <Hero />
        <About />
        <TeamSection />
        <Services />
        <Process />
        <Checklist />
        <Contact />
      </main>
      <Footer />
    </>
  );
}
