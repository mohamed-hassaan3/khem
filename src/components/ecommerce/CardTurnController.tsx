"use client";

import { useEffect } from "react";

/**
 * The one listener that turns every product card on the page — mounted once,
 * in the `[locale]` layout.
 *
 * `<ProductCard>` is a Server Component and stays one: its turn button is plain
 * server HTML marked `data-card-turn`, and this delegated handler does the
 * rest. A grid of twenty cards therefore hydrates no per-card component for the
 * turn (Stage C brief: "one shared listener").
 *
 * On a turn it flips `data-turned` on the card (the CSS in `globals.css` does
 * the motion), sets the button's `aria-pressed`, makes the back readable
 * (`aria-hidden`/`inert` off) and takes the front's add control out of reach
 * (`inert` on) — and the reverse on the way back.
 */
export default function CardTurnController() {
  useEffect(() => {
    function setTurned(card: HTMLElement, button: HTMLElement, turned: boolean) {
      card.toggleAttribute("data-turned", turned);
      button.setAttribute("aria-pressed", String(turned));
      for (const back of card.querySelectorAll<HTMLElement>("[data-turn-back]")) {
        back.inert = !turned;
        back.setAttribute("aria-hidden", String(!turned));
      }
      for (const front of card.querySelectorAll<HTMLElement>("[data-turn-front]")) {
        front.inert = turned;
      }
    }

    function onClick(event: MouseEvent) {
      if (!(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>("[data-card-turn]");
      if (!button) return;
      const card = button.closest<HTMLElement>("[data-turn-card]");
      if (!card) return;
      event.preventDefault();
      setTurned(card, button, !card.hasAttribute("data-turned"));
    }

    /* Escape turns a card back when focus is on its turn button. */
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape" || !(event.target instanceof Element)) return;
      const button = event.target.closest<HTMLElement>("[data-card-turn]");
      const card = button?.closest<HTMLElement>("[data-turn-card]");
      if (button && card?.hasAttribute("data-turned")) setTurned(card, button, false);
    }

    document.addEventListener("click", onClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  return null;
}
