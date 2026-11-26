import Image from "next/image";
import Link from "next/link";
import { HomeAccountLinks } from "./HomeAccountLinks";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="page-width hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Better finds for <em>every day.</em></h1>
          <p className="hero-description">
            Shop everyday essentials for your desk, your bag, and wherever the day takes you.
          </p>
          <Link className="store-button" href="/shop">Shop the catalogue</Link>
        </div>
        <div className="hero-art">
          <Image
            src="/storefront/everyday-edit.webp"
            alt="Olive headphones, folded fabric, and a ceramic mug in warm sunlight"
            fill
            preload
            sizes="(max-width: 768px) calc(100vw - 2rem), (max-width: 1280px) 55vw, 42rem"
          />
        </div>
      </section>

      <section className="page-width preview" aria-labelledby="preview-title">
        <div className="preview-intro">
          <h2 id="preview-title">Your Exomaerc account</h2>
          <p>Manage your profile and saved delivery addresses.</p>
        </div>
        <HomeAccountLinks />
      </section>
    </main>
  );
}
