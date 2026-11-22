"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight, Pause, Play } from "lucide-react";
import { DISCOVERY_SET_IMAGES, DISCOVERY_SET_ORIGINAL_PRICE, DISCOVERY_SET_PATH, DISCOVERY_SET_PRICE, DISCOVERY_SET_SAMPLE_COUNT, DISCOVERY_SET_SAMPLE_SIZE_ML } from "@/lib/discovery-set";
import { formatINR } from "@/lib/currency";
import styles from "./HomeKitDiscoveryTeasers.module.css";

const photographs = DISCOVERY_SET_IMAGES.map(src => src.replace(".png", "-home.webp"));
const captions = ["The signature box", "The fragrance samples", "Inside the discovery box", "The complete set", "Why choose HUME", "What’s inside"];

export default function HomeKitDiscoveryTeasers() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const [interacting, setInteracting] = useState(false);
  useEffect(() => {
    if (paused || interacting) return;
    const timer = window.setInterval(() => {
      if (!document.hidden && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) setActive(index => (index + 1) % photographs.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [paused, interacting]);

  return <section className={styles.section} aria-labelledby="discovery-heading">
    <div className={styles.feature}>
      <div className={styles.gallery} onMouseEnter={() => setInteracting(true)} onMouseLeave={() => setInteracting(false)} onFocusCapture={() => setInteracting(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) setInteracting(false); }}>
        <Link href={DISCOVERY_SET_PATH} className={styles.photograph} aria-label="Explore the HUME Discovery Set">
          {photographs.map((src, index) => <Image key={src} src={src} alt={active === index ? `HUME Discovery Set — ${captions[index]}` : ""} aria-hidden={active !== index} unoptimized fill sizes="(max-width: 767px) 100vw, 55vw" className={`${styles.image} ${index >= 3 ? styles.contain : ""} ${active === index ? styles.active : ""}`} />)}
        </Link>
        <span className={styles.photoLabel}>The discovery edit <span>01 / HUME</span></span>
        <div className={styles.galleryBar}>
          <div className={styles.photoChoices} aria-label="Discovery Set photographs">
            {photographs.map((src, index) => <button key={src} type="button" onClick={() => setActive(index)} aria-pressed={active === index} aria-label={`Show ${captions[index].toLowerCase()}`}><Image src={src} alt="" unoptimized fill sizes="44px" className="object-cover" /></button>)}
          </div>
          <button type="button" className={styles.pause} onClick={() => setPaused(value => !value)} aria-label={paused ? "Play discovery images" : "Pause discovery images"}>{paused ? <Play size={14} /> : <Pause size={14} />}</button>
        </div>
      </div>
      <div className={styles.story}>
        <p className={styles.eyebrow}>HUME Discovery Set</p>
        <h2 id="discovery-heading">Many scents.<br /><em>One that’s you.</em></h2>
        <p className={styles.description}>Meet your next signature, one scent at a time. Choose {DISCOVERY_SET_SAMPLE_COUNT} fragrances, try them on your skin, and fall for your favourite.</p>
        <div className={styles.details}>
          <div><strong>{DISCOVERY_SET_SAMPLE_COUNT}</strong><span>Scents you choose</span></div>
          <div><strong>{DISCOVERY_SET_SAMPLE_SIZE_ML}<small>ml</small></strong><span>In every tester</span></div>
          <div><strong>30–40<small>%</small></strong><span>Perfume oil</span></div>
        </div>
        <div className={styles.purchase}>
          <div className={styles.price}><span>{formatINR(DISCOVERY_SET_PRICE)}</span><del>{formatINR(DISCOVERY_SET_ORIGINAL_PRICE)}</del></div>
          <span className={styles.extrait}>Extrait de Parfum</span>
        </div>
        <Link href={DISCOVERY_SET_PATH} className={styles.cta}>Build your discovery set <ArrowUpRight size={19} /></Link>
        <p className={styles.footnote}>Explore first. Find your favourite. Make it yours.</p>
      </div>
    </div>
  </section>;
}
