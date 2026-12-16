import AnnouncementBar from "@/components/public/AnnouncementBar";
import Navbar from "@/components/public/Navbar";
import Footer from "@/components/public/Footer";
import CartDrawer from "@/components/public/CartDrawer";
import SmoothScroll from "@/components/public/fx/SmoothScroll";
import CustomCursor from "@/components/public/fx/CustomCursor";

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <div className="sticky top-0 z-50" data-site-header>
        <AnnouncementBar />
        <Navbar />
      </div>
      <CartDrawer />
      <main className="min-h-screen">{children}</main>
      <Footer />
      <SmoothScroll />
      <CustomCursor />
      <div aria-hidden className="vm-grain" />
    </>
  );
}
