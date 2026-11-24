import Image from "next/image";
import { HeroAccountLink, HomeAccountLinks } from "./HomeAccountLinks";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="page-width hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <h1 id="hero-title">Better finds for <em>every day.</em></h1>
          <p className="hero-description">
            Your next everyday favorites are on their way. The Exomaerc online store opens soon.
          </p>
          <HeroAccountLink />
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
          <h2 id="preview-title">Get ready to shop</h2>
          <p>Add your delivery details ahead of launch.</p>
        </div>
        <HomeAccountLinks />
      </section>
    </main>
  );
}
