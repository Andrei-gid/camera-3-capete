// Current offer (from 23 December 2026): camera 750 lei (was 800) + a free microSD 64 GB card with every camera.
// No end date, so no countdown is shown anywhere. Courier delivery is NOT free in this offer.
// The offer is shown in a pop-up and under the hero photo, and applied automatically in every order form.
//
// To run a dated promo: set `end` and `datesLabel`. To stop the gift: set `enabled: false`.

export const PROMO = {
  enabled: true,
  id: "2026-12-23_card", // change for a new promo so returning visitors see the pop-up again
  start: new Date("2026-12-23T00:00:00+02:00").getTime(),
  end: Number.POSITIVE_INFINITY, // no end date
  minQty: 1, // the promo applies to orders of at least this many cameras (the 2/3-camera discounts stay on top)
  giftAddonId: "microsd", // accessory given for free (must exist in content.addons)
  freeDelivery: false, // true = courier to the door at 0 lei
  popupDelayMs: 15_000, // pop-up after this time on the page (tab visible)...
  popupScroll: 0.5, // ...or once this share of the page is scrolled, whichever comes first; once per visit
  datesLabel: "", // e.g. "13 – 20 noiembrie" for a dated promo
};

/** True while the promo runs. `?promo=preview` forces it on (for checking the design). */
export const promoActive = (now = Date.now()): boolean => {
  if (promoPreview()) return true;
  return PROMO.enabled && now >= PROMO.start && now < PROMO.end;
};

/** True when an order of `qty` cameras gets the promo right now. */
export const promoFor = (qty: number, now = Date.now()) => promoActive(now) && qty >= PROMO.minQty;

export const promoPreview = (): boolean => {
  try {
    return new URLSearchParams(window.location.search).get("promo") === "preview";
  } catch {
    return false;
  }
};

/** Event asking the order form to select a package (sent by the pop-up button). */
export const SELECT_PACKAGE_EVENT = "luxcam:select-package";
