import Image from "next/image";
import Link from "next/link";

export default function HomePage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <section className="page-width hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="eyebrow">Store preview</p>
          <h1 id="hero-title">Better finds for <em>every day.</em></h1>
          <p className="hero-description">
            Your next everyday favorites are on their way. Set up your Exomaerc account before the store opens.
          </p>
          <Link className="store-button" href="/account?view=register">
            Create an account <span aria-hidden="true">↗</span>
          </Link>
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

      <section id="store-preview" className="page-width preview" aria-labelledby="preview-title">
        <div className="preview-intro">
          <h2 id="preview-title">Get ready to shop</h2>
          <p>Start with an account and add your delivery details ahead of launch.</p>
        </div>
        <div className="preview-links">
          <Link href="/account?view=register">
            <span><strong>New to Exomaerc?</strong><span>Create a customer account</span></span>
            <span className="preview-arrow" aria-hidden="true">↗</span>
          </Link>
          <Link href="/account">
            <span><strong>Already have an account?</strong><span>Manage your profile and addresses</span></span>
            <span className="preview-arrow" aria-hidden="true">↗</span>
          </Link>
        </div>
      </section>
    </main>
  );
}
