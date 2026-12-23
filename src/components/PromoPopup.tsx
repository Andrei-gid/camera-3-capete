import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Gift, Truck, Wallet, X } from "lucide-react";
import { useContent } from "@/hooks/useContent";
import { getAddons, deliveryFee } from "@/data/siteContent";
import { PROMO, promoActive, promoFor, promoPreview } from "@/data/promo";
import { DEFAULT_CUTOUT } from "@/components/effects/ProductRender";
import { trackCustom } from "@/lib/metaPixel";
import "./PromoPopup.css";

// "Free microSD card" offer pop-up (see data/promo.ts).
// Shown once per visit: after PROMO.popupDelayMs on the page or at PROMO.popupScroll of the page,
// never while the visitor is typing or the order form is on screen.
// The button opens the checkout page with 1 camera selected; the promo is applied
// there automatically (free microSD per camera), for any quantity.

// Once per visit: a new tab / new visit shows it again; moving between pages of the same visit does not.
const SEEN_KEY = `luxcam_promo_seen_${PROMO.id}`;

const seenThisVisit = () => {
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
};
const markSeen = () => {
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    /* storage blocked: it may show again on the next page of the same visit */
  }
};

const isTyping = () => {
  const el = document.activeElement as HTMLElement | null;
  return !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
};

/** The order form is on screen: the visitor is already ordering, do not interrupt. */
const formOnScreen = () => {
  const r = document.getElementById("comanda")?.getBoundingClientRect();
  return !!r && r.top < window.innerHeight * 0.8 && r.bottom > 0;
};
const scrolledShare = () => window.scrollY / Math.max(1, document.documentElement.scrollHeight - window.innerHeight);

/** Values of the offer for 1 camera, taken from the live content. */
const usePromoNumbers = () => {
  const c = useContent();
  const card = getAddons(c).find((a) => a.id === PROMO.giftAddonId);
  const fee = PROMO.freeDelivery ? 0 : deliveryFee(c, "courier");
  const price = c.product.price;
  const oldPrice = Math.max(price, c.product.oldPrice ?? 0);
  const cardValue = card?.price ?? 0;
  const full = oldPrice + cardValue;
  return { price, oldPrice, card, cardValue, fee, full, saved: full - price };
};

export const PromoPopup = () => {
  const navigate = useNavigate();
  const c = useContent();
  const n = usePromoNumbers();
  const [open, setOpen] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const ctaRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const preview = promoPreview();

  // timer: counts only while the tab is visible; waits if the visitor is typing
  useEffect(() => {
    if (!promoActive()) return;
    if (new URLSearchParams(window.location.search).has("ad")) return; // ad-recording mode
    if (!preview && seenThisVisit()) return;
    const need = preview ? 1500 : PROMO.popupDelayMs;
    let spent = 0;
    let last = performance.now();
    const t = window.setInterval(() => {
      const now = performance.now();
      if (document.visibilityState === "visible") spent += now - last;
      last = now;
      if ((spent >= need || (!preview && scrolledShare() >= PROMO.popupScroll)) && !isTyping() && !formOnScreen()) {
        window.clearInterval(t);
        lastFocus.current = document.activeElement as HTMLElement | null;
        setOpen(true);
        if (!preview) {
          markSeen();
          trackCustom("PromoPopupView", { promo: PROMO.id });
        }
      }
    }, 250);
    return () => window.clearInterval(t);
  }, [preview]);

  const close = useCallback(() => {
    if (!promoPreview()) trackCustom("PromoPopupClose", { promo: PROMO.id });
    setLeaving(true);
    window.setTimeout(() => {
      setOpen(false);
      setLeaving(false);
      lastFocus.current?.focus?.();
    }, 260);
  }, []);

  // ESC, scroll lock, focus
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("keydown", onKey);
    const prev = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    const f = window.setTimeout(() => ctaRef.current?.focus({ preventScroll: true }), 350);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = prev;
      window.clearTimeout(f);
    };
  }, [open, close]);

  const order = () => {
    if (!preview) trackCustom("PromoPopupClick", { promo: PROMO.id });
    setOpen(false);
    document.documentElement.style.overflow = "";
    navigate("/order", { state: { quantity: 1 } });
    window.scrollTo(0, 0);
  };

  if (!open || !n.card) return null;
  const cam = c.media.specsImage || DEFAULT_CUTOUT;

  return createPortal(
    <div className={`pp-root ${leaving ? "pp-out" : ""}`} role="presentation" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="pp-card" role="dialog" aria-modal="true" aria-labelledby="pp-title" aria-describedby="pp-desc">
        <button type="button" className="pp-x" onClick={close} aria-label="Închide">
          <X />
        </button>

        <p className="pp-gift-tag"><Gift /> Cadou la fiecare cameră</p>

        {/* the free card in front, the camera behind it */}
        <div className="pp-duo" aria-hidden>
          <img className="pp-duo-cam" src={cam} alt="" draggable={false} />
          <img className="pp-duo-sd" src={n.card.image} alt="" draggable={false} />
        </div>

        <h2 id="pp-title" className="pp-title">
          {n.card.title}
          <br />
          <span>CADOU</span>
        </h2>
        <p id="pp-desc" className="pp-sub">Primiți gratuit un card la fiecare cameră comandată.</p>

        <dl className="pp-sum">
          <div>
            <dt>Cameră cu 3 capete</dt>
            <dd>{n.oldPrice > n.price && <s>{n.oldPrice} lei</s>} {n.price} lei</dd>
          </div>
          <div className="is-free">
            <dt>{n.card.title}</dt>
            <dd><s>{n.cardValue} lei</s> 0 lei</dd>
          </div>
        </dl>

        <div className="pp-price">
          <div>
            <small>Cameră + card</small>
            <b>
              {n.price}
              <span>lei</span>
            </b>
          </div>
          {n.saved > 0 && (
            <div className="pp-save">
              <s>{n.full} lei</s>
              <em>Economisiți {n.saved} lei</em>
            </div>
          )}
        </div>

        <button ref={ctaRef} type="button" className="pp-cta" onClick={order}>
          <span>Comandă acum</span>
          <span className="pp-cta-p">
            {n.price} lei <ArrowRight />
          </span>
        </button>
        <button type="button" className="pp-later" onClick={close}>
          Nu acum
        </button>

        <div className="pp-trust">
          <span>
            <Wallet /> Plată la livrare
          </span>
          {n.fee > 0 && (
            <span>
              <Truck /> Curier +{n.fee} lei
            </span>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
};

/** The free card shown large under the hero photo (never on top of it). */
export const GiftHeroCard = () => {
  const n = usePromoNumbers();
  if (!promoActive() || !n.card) return null;
  return (
    <div className="gh">
      <img src={n.card.image} alt={n.card.title} draggable={false} />
      <div>
        <span className="gh-tag"><Gift /> Cadou</span>
        <b>{n.card.title}</b>
        <span className="gh-p"><s>{n.cardValue} lei</s> 0 lei</span>
        <small>la fiecare cameră comandată</small>
      </div>
    </div>
  );
};

/** The free card at the top of the accessories in the order forms: always included, nothing to choose. */
export const GiftOrderCard = ({ qty }: { qty: number }) => {
  const n = usePromoNumbers();
  if (!promoFor(qty) || !n.card) return null;
  return (
    <div className="gh gh-order">
      <img src={n.card.image} alt={n.card.title} draggable={false} />
      <div>
        <span className="gh-tag"><Gift /> Cadou inclus</span>
        <b>{qty > 1 ? `${qty} × ` : ""}{n.card.title}</b>
        <span className="gh-p"><s>{n.cardValue * qty} lei</s> 0 lei</span>
        <small>{n.card.text}</small>
      </div>
    </div>
  );
};

export default PromoPopup;
