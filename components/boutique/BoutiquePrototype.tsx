"use client";

import dynamic from "next/dynamic";
import { Component, useCallback, useEffect, useReducer, useRef, useState, type CSSProperties, type ReactNode } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { Check, ChevronLeft, ChevronRight, Grid2X2, Hand, Minus, Plus, RotateCcw, ShoppingBag, Trash2, X } from "lucide-react";
import { BOUTIQUE_CATEGORIES, BOUTIQUE_PRODUCTS, CATEGORY_BY_ID, PRODUCT_BY_ID, formatPrice, type BoutiqueProduct, type CategoryId } from "./catalog";
import { MAX_PROTOTYPE_QUANTITY, PROTOTYPE_CART_KEY, prototypeCartTotal, readPrototypeCart, setPrototypeQuantity, type PrototypeCartItem } from "./prototype-cart";
import type { CameraCommand, SceneControls } from "./BoutiqueScene";
import styles from "./boutique.module.css";

gsap.registerPlugin(useGSAP);
const BoutiqueScene = dynamic(() => import("./BoutiqueScene"), { ssr: false });
type Panel = { kind: "product"; productId: string } | { kind: "cart" } | { kind: "catalog" } | null;
type CartState = { items: PrototypeCartItem[]; restored: boolean };
type CartAction = { type: "restore"; items: PrototypeCartItem[] } | { type: "quantity"; productId: string; quantity: number };

function cartReducer(state: CartState, action: CartAction): CartState {
  if (action.type === "restore") return { items: action.items, restored: true };
  return { ...state, items: setPrototypeQuantity(state.items, action.productId, action.quantity) };
}

class SceneBoundary extends Component<{ children: ReactNode; fallback: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  render() { return this.state.failed ? this.props.fallback : this.props.children; }
}

function Unavailable({ onUnavailable }: { onUnavailable: () => void }) {
  useEffect(onUnavailable, [onUnavailable]);
  return null;
}

function BottleIllustration({ product, small = false }: { product: BoutiqueProduct; small?: boolean }) {
  return <div aria-hidden="true" data-shape={product.shape} className={`${styles.bottleIllustration} ${small ? styles.smallBottle : ""}`} style={{ "--bottle-color": product.color } as CSSProperties}>
    <div className={styles.illustrationCap} />
    <div className={styles.illustrationNeck} />
    <div className={`${styles.illustrationGlass} ${product.shape === "round" ? styles.roundGlass : ""}`}>
      <div className={styles.illustrationLabel}><span>H U M E</span><strong>{product.name}</strong><span>FRAGRANCE · EAU DE PARFUM</span></div>
    </div>
  </div>;
}

export default function BoutiquePrototype() {
  const root = useRef<HTMLElement>(null);
  const controls = useRef<SceneControls | null>(null);
  const browseButton = useRef<HTMLButtonElement>(null);
  const lastTrigger = useRef<HTMLElement | null>(null);
  const [command, setCommand] = useState<CameraCommand>({ category: null, sequence: 0 });
  const [activeCategory, setActiveCategory] = useState<CategoryId | null>(null);
  const [catalogFilter, setCatalogFilter] = useState<CategoryId | null>(null);
  const [panel, setPanel] = useState<Panel>(null);
  const [sceneState, setSceneState] = useState<"loading" | "ready" | "unavailable">("loading");
  const [sceneKey, setSceneKey] = useState(0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [rootWidth, setRootWidth] = useState(1200);
  const [hover, setHover] = useState<{ product: BoutiqueProduct; x: number; y: number } | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [cart, dispatch] = useReducer(cartReducer, { items: [], restored: false });
  const category = activeCategory ? CATEGORY_BY_ID[activeCategory] : null;
  const selectedProduct = panel?.kind === "product" ? PRODUCT_BY_ID.get(panel.productId) : undefined;
  const cartCount = cart.items.reduce((total, item) => total + item.quantity, 0);
  const total = prototypeCartTotal(cart.items);
  const visibleProducts = catalogFilter ? BOUTIQUE_PRODUCTS.filter((product) => product.category === catalogFilter) : BOUTIQUE_PRODUCTS;
  const alreadyInCart = selectedProduct ? cart.items.find((item) => item.productId === selectedProduct.id)?.quantity ?? 0 : 0;

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReducedMotion(media.matches);
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    const element = root.current;
    if (!element) return;
    const observer = new ResizeObserver(([entry]) => setRootWidth(entry.contentRect.width));
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let items: PrototypeCartItem[] = [];
    try { items = readPrototypeCart(window.localStorage.getItem(PROTOTYPE_CART_KEY)); } catch { /* In-memory cart still works when storage is blocked. */ }
    dispatch({ type: "restore", items });
    const sync = (event: StorageEvent) => {
      if (event.key === PROTOTYPE_CART_KEY) dispatch({ type: "restore", items: readPrototypeCart(event.newValue) });
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  useEffect(() => {
    if (!cart.restored) return;
    try { window.localStorage.setItem(PROTOTYPE_CART_KEY, JSON.stringify(cart.items)); } catch { /* Keep the cart usable without persistence. */ }
  }, [cart]);

  useGSAP(() => {
    gsap.fromTo("[data-boutique-intro]", { opacity: 0, y: 12 }, { opacity: 1, y: 0, duration: reducedMotion ? 0 : 0.75, stagger: reducedMotion ? 0 : 0.08, ease: "power2.out" });
  }, { scope: root, dependencies: [reducedMotion], revertOnUpdate: true });

  const ready = useCallback(() => setSceneState("ready"), []);
  const unavailable = useCallback(() => setSceneState("unavailable"), []);
  const manualLook = useCallback(() => setActiveCategory(null), []);
  const handleHover = useCallback((product: BoutiqueProduct | null, point?: { x: number; y: number }) => {
    setHover(product && point ? { product, ...point } : null);
  }, []);

  const openProduct = useCallback((product: BoutiqueProduct) => {
    if (document.activeElement instanceof HTMLElement && document.activeElement !== document.body) lastTrigger.current = document.activeElement;
    else lastTrigger.current = browseButton.current;
    setHover(null);
    setQuantity(1);
    setPanel({ kind: "product", productId: product.id });
  }, []);

  const focusCategory = (id: CategoryId | null) => {
    setActiveCategory(id);
    setHover(null);
    setCommand((current) => ({ category: id, sequence: current.sequence + 1 }));
    setAnnouncement(id ? `${CATEGORY_BY_ID[id].name} shelf, ${CATEGORY_BY_ID[id].wall} wall. Four fragrances.` : "Room overview.");
  };

  const openPanel = (next: NonNullable<Panel>, trigger: HTMLElement) => {
    lastTrigger.current = trigger;
    setHover(null);
    if (next.kind === "catalog") setCatalogFilter(activeCategory);
    setPanel(next);
  };

  const addToCart = () => {
    if (!selectedProduct || !cart.restored) return;
    dispatch({ type: "quantity", productId: selectedProduct.id, quantity: alreadyInCart + quantity });
    setAnnouncement(`${quantity} ${selectedProduct.name} added to your prototype bag.`);
    setPanel({ kind: "cart" });
  };

  const canAdd = cart.restored && alreadyInCart < MAX_PROTOTYPE_QUANTITY;

  return (
    <main ref={root} className={styles.prototype} aria-label="HUME Fragrance virtual perfume boutique">
      <header className={styles.header} data-boutique-intro>
        <div className={styles.brand} aria-label="HUME Fragrance"><span>HUME</span><span className={styles.brandCaption}>FRAGRANCE</span></div>
        <div className={styles.headerActions}>
          <span className={styles.prototypeBadge}>Interactive prototype</span>
          <button ref={browseButton} className={styles.browseButton} aria-label="Browse bottles" onClick={(event) => openPanel({ kind: "catalog" }, event.currentTarget)}><Grid2X2 size={16} /><span>Browse bottles</span></button>
          <button className={styles.bagButton} onClick={(event) => openPanel({ kind: "cart" }, event.currentTarget)} aria-label={`Open prototype bag, ${cartCount} ${cartCount === 1 ? "item" : "items"}`}><ShoppingBag size={17} /><span className={styles.bagLabel}>Bag</span><span className={styles.bagCount}>{cartCount}</span></button>
        </div>
      </header>

      <section className={styles.experience} aria-label="Interactive three-wall perfume room">
        <div className={styles.scene} tabIndex={0} role="region" aria-label="3D room. Drag to look. Use left and right arrow keys to turn, plus and minus to zoom, or Home to reset. Browse bottles provides a text alternative."
          onKeyDown={(event) => {
            if (panel || event.target !== event.currentTarget) return;
            if (["ArrowLeft", "ArrowRight", "+", "=", "-", "Home"].includes(event.key)) event.preventDefault();
            if (event.key === "ArrowLeft") controls.current?.pan(-1);
            if (event.key === "ArrowRight") controls.current?.pan(1);
            if (event.key === "+" || event.key === "=") controls.current?.zoom(-1);
            if (event.key === "-") controls.current?.zoom(1);
            if (event.key === "Home") focusCategory(null);
          }}>
          {sceneState !== "unavailable" && <SceneBoundary key={sceneKey} fallback={<Unavailable onUnavailable={unavailable} />}>
            <BoutiqueScene command={command} controlsRef={controls} reducedMotion={reducedMotion} paused={Boolean(panel)} onReady={ready} onUnavailable={unavailable} onSelect={openProduct} onManualLook={manualLook} onHover={handleHover} />
          </SceneBoundary>}
        </div>

        <div className={styles.roomHeading} data-boutique-intro><p>THE VIRTUAL BOUTIQUE</p><h1>A world of <em>fragrance.</em></h1></div>

        {sceneState === "loading" && <div className={styles.loading} role="status"><span className={styles.loadingMark}>H</span><span>Opening HUME Fragrance</span></div>}
        {sceneState === "unavailable" && <div className={styles.fallback}>
          <span className={styles.eyebrow}>THE COLLECTION IS STILL OPEN</span><h2>A different way<br />to discover.</h2><p>The 3D room isn’t available in this browser. Explore every fragrance in the bottle browser.</p>
          <button className={styles.primaryButton} onClick={(event) => openPanel({ kind: "catalog" }, event.currentTarget)}><Grid2X2 size={17} />Browse all fragrances</button>
          <button className={styles.textButton} onClick={() => { setSceneKey((key) => key + 1); setSceneState("loading"); }}>Try the 3D room again</button>
        </div>}

        {sceneState === "ready" && <>
          <div className={styles.viewControls} data-boutique-intro>
            <button aria-label="Zoom in" onClick={() => controls.current?.zoom(-1)}><Plus size={18} /></button>
            <button aria-label="Zoom out" onClick={() => controls.current?.zoom(1)}><Minus size={18} /></button>
            <span />
            <button aria-label="Reset room view" onClick={() => focusCategory(null)}><RotateCcw size={17} /></button>
          </div>
          <div className={styles.wallCompass} aria-label="Room layout">
            <button aria-label="Look at left wall" onClick={() => focusCategory("fresh")} className={category?.wall === "left" ? styles.compassActive : ""}>Left</button>
            <svg width="57" height="27" viewBox="0 0 57 27" fill="none" aria-hidden="true"><path d="M2 23V9L16 2H41L55 9V23" stroke="currentColor" /><path d="M16 2V17M41 2V17" stroke="currentColor" opacity=".5" /><path d="M23 24L28.5 19L34 24" stroke="currentColor" /></svg>
            <button aria-label="Look at right wall" onClick={() => focusCategory("oud")} className={category?.wall === "right" ? styles.compassActive : ""}>Right</button>
          </div>
        </>}

        <div className={styles.shelfCaption} data-boutique-intro>
          <p>{category ? `${category.wall.toUpperCase()} WALL · 4 FRAGRANCES` : "THREE WALLS. SEVEN SCENT FAMILIES."}</p>
          <h2>{category?.name ?? "Your next signature awaits."}</h2>
          {category && <span>{category.mood}</span>}
        </div>
        <div className={styles.gestureHint}><Hand size={15} /><span>Drag to look · Tap a bottle to discover</span></div>

        <nav className={styles.categoryDock} aria-label="Scent categories" data-boutique-intro>
          <button className={`${styles.overviewButton} ${activeCategory === null ? styles.categoryActive : ""}`} aria-label="View all shelves" aria-pressed={activeCategory === null} onClick={() => focusCategory(null)}><Grid2X2 size={17} /><span>All shelves</span></button>
          <span className={styles.dockDivider} />
          <div className={styles.categoryScroller}>
            {BOUTIQUE_CATEGORIES.map((item) => <button key={item.id} className={`${styles.categoryButton} ${activeCategory === item.id ? styles.categoryActive : ""}`} aria-pressed={activeCategory === item.id} onClick={(event) => {
              focusCategory(item.id);
              event.currentTarget.scrollIntoView({ behavior: reducedMotion ? "instant" : "smooth", block: "nearest", inline: "nearest" });
            }}><span className={styles.categorySwatch} style={{ backgroundColor: item.color }} />{item.name}</button>)}
          </div>
        </nav>
      </section>

      {hover && !panel && <div className={styles.hoverLabel} role="tooltip" style={{ left: Math.max(12, Math.min(hover.x, rootWidth - 200)), top: Math.max(90, hover.y - 75) }}><span>{CATEGORY_BY_ID[hover.product.category].name}</span><strong>{hover.product.name}</strong><span>{formatPrice(hover.product.price)} · Discover</span></div>}
      <p className={styles.srOnly} aria-live="polite" role="status">{announcement}</p>

      <Dialog.Root open={panel !== null} onOpenChange={(open) => { if (!open) setPanel(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay className={styles.dialogOverlay} />
          <Dialog.Content className={`${styles.dialogPanel} ${panel?.kind === "catalog" ? styles.catalogPanel : ""}`} onCloseAutoFocus={(event) => { event.preventDefault(); (lastTrigger.current?.isConnected ? lastTrigger.current : browseButton.current)?.focus(); }}>
            <div className={styles.panelHeader}>
              <div><p className={styles.eyebrow}>{panel?.kind === "cart" ? "YOUR SELECTION" : panel?.kind === "catalog" ? "FIND YOUR FEELING" : "HUME FRAGRANCE"}</p>
                <Dialog.Title className={styles.panelTitle}>{panel?.kind === "cart" ? `Your bag (${cartCount})` : panel?.kind === "catalog" ? "The collection" : selectedProduct?.name}</Dialog.Title>
              </div>
              <Dialog.Close className={styles.iconButton} aria-label="Close panel"><X size={21} /></Dialog.Close>
            </div>

            {panel?.kind === "product" && selectedProduct && <>
              <Dialog.Description className={styles.srOnly}>{selectedProduct.description} Demo fragrance, 50 ml, {formatPrice(selectedProduct.price)}.</Dialog.Description>
              <div className={styles.panelScroll}>
                <button className={styles.backToCollection} onClick={() => setPanel({ kind: "catalog" })}><ChevronLeft size={15} />Back to collection</button>
                <div className={styles.productStage} style={{ "--product-tint": selectedProduct.color } as CSSProperties}><span className={styles.stageCategory}>{CATEGORY_BY_ID[selectedProduct.category].name}</span><BottleIllustration product={selectedProduct} /><span className={styles.stageVolume}>50 ML / EAU DE PARFUM</span></div>
                <div className={styles.productSummary}><span>{CATEGORY_BY_ID[selectedProduct.category].name} · 50 ml</span><strong>{formatPrice(selectedProduct.price)}</strong></div>
                <p className={styles.productDescription}>{selectedProduct.description}</p>
                <div className={styles.notes}><h3>The composition</h3>{(["top", "heart", "base"] as const).map((level) => <div key={level}><span>{level}</span><p>{selectedProduct.notes[level].join(" · ")}</p></div>)}</div>
                <p className={styles.demoNotice}>Demo fragrance, notes, and price. Not a live HUME product.</p>
              </div>
              <div className={styles.panelFooter}>
                <div className={styles.addRow}><div className={styles.quantityControl} aria-label="Product quantity"><button aria-label="Decrease product quantity" disabled={quantity <= 1} onClick={() => setQuantity((value) => value - 1)}><Minus size={15} /></button><output aria-live="polite">{quantity}</output><button aria-label="Increase product quantity" disabled={quantity >= MAX_PROTOTYPE_QUANTITY - alreadyInCart} onClick={() => setQuantity((value) => value + 1)}><Plus size={15} /></button></div>
                  <button className={styles.primaryButton} disabled={!canAdd} onClick={addToCart}><ShoppingBag size={17} />{alreadyInCart >= MAX_PROTOTYPE_QUANTITY ? "Bag limit reached" : `Add to bag · ${formatPrice(selectedProduct.price * quantity)}`}</button></div>
                <p className={styles.footerNote}>Prototype bag · No payment or order is created</p>
              </div>
            </>}

            {panel?.kind === "cart" && <>
              <Dialog.Description className={styles.srOnly}>Your local prototype cart. Update quantities or remove fragrances. Checkout is not connected.</Dialog.Description>
              <div className={styles.panelScroll}>
                {cart.items.length === 0 ? <div className={styles.emptyBag}><ShoppingBag size={34} strokeWidth={1} /><h3>A little room for discovery.</h3><p>Your bag is waiting for its first fragrance.</p><button className={styles.primaryButton} onClick={() => setPanel({ kind: "catalog" })}>Explore the collection</button></div> : <div className={styles.cartItems}>{cart.items.map((item) => {
                  const product = PRODUCT_BY_ID.get(item.productId)!;
                  return <div className={styles.cartItem} key={item.productId}>
                    <button className={styles.cartThumbnail} aria-label={`View ${product.name}`} onClick={() => { setQuantity(1); setPanel({ kind: "product", productId: product.id }); }}><BottleIllustration product={product} small /></button>
                    <div className={styles.cartItemDetails}><button className={styles.cartProductName} onClick={() => { setQuantity(1); setPanel({ kind: "product", productId: product.id }); }}>{product.name}</button><span>{CATEGORY_BY_ID[product.category].name} · 50 ml</span><strong>{formatPrice(product.price * item.quantity)}</strong>
                      <div className={styles.quantityControl}><button aria-label={`Decrease ${product.name} quantity`} onClick={() => dispatch({ type: "quantity", productId: product.id, quantity: item.quantity - 1 })}><Minus size={14} /></button><output aria-label={`${product.name} quantity`} aria-live="polite">{item.quantity}</output><button aria-label={`Increase ${product.name} quantity`} disabled={item.quantity >= MAX_PROTOTYPE_QUANTITY} onClick={() => dispatch({ type: "quantity", productId: product.id, quantity: item.quantity + 1 })}><Plus size={14} /></button></div>
                    </div>
                    <button className={styles.removeButton} aria-label={`Remove ${product.name} from bag`} onClick={() => dispatch({ type: "quantity", productId: product.id, quantity: 0 })}><Trash2 size={16} /></button>
                  </div>;
                })}</div>}
              </div>
              <div className={styles.panelFooter}><div className={styles.cartTotal}><span>Subtotal</span><strong>{formatPrice(total)}</strong></div><div className={styles.prototypeCheckout}><Check size={16} /><span>Saved in this browser. Checkout isn’t connected.</span></div><button className={styles.secondaryButton} onClick={() => setPanel(null)}>Continue exploring</button></div>
            </>}

            {panel?.kind === "catalog" && <>
              <Dialog.Description className={styles.catalogDescription}>28 demo fragrances. Explore a family or discover them all.</Dialog.Description>
              <div className={styles.catalogFilters} aria-label="Filter demo fragrances"><button aria-pressed={!catalogFilter} onClick={() => setCatalogFilter(null)}>All</button>{BOUTIQUE_CATEGORIES.map((item) => <button key={item.id} aria-pressed={catalogFilter === item.id} onClick={() => setCatalogFilter(item.id)}>{item.name}</button>)}</div>
              <div className={styles.panelScroll}><div className={styles.catalogList}>{visibleProducts.map((product) => <button key={product.id} className={styles.catalogProduct} onClick={() => { setQuantity(1); setPanel({ kind: "product", productId: product.id }); }}><div className={styles.catalogThumbnail}><BottleIllustration product={product} small /></div><div><span>{CATEGORY_BY_ID[product.category].name}</span><h3>{product.name}</h3><p>{formatPrice(product.price)} · 50 ml</p></div><ChevronRight size={17} /></button>)}</div></div>
              <div className={styles.catalogFooter}>Prototype catalog · Illustrative products and prices</div>
            </>}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </main>
  );
}
