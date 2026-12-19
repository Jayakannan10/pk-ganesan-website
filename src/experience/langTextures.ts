"use client";

import * as THREE from "three";
import gsap from "gsap";
import type { Lang } from "@/lib/lang";

export type TextureSet<K extends string> = Record<K, THREE.CanvasTexture>;
type Drawn<K extends string> = Record<K, { canvas: HTMLCanvasElement; srgb?: boolean }>;

/**
 * A set of canvas textures that follows the page language with an "ink fade": the new
 * language is drawn into a second set and `mix` runs 0 → 1, so a shader can cross-fade
 * from `a` to `b`. When the fade ends, `b` becomes `a` and the old set is freed.
 */
export class LangTextures<K extends string> {
  a: TextureSet<K>;
  b: TextureSet<K>;
  mix = { value: 0 };
  lang: Lang;
  private tween: gsap.core.Tween | null = null;

  constructor(
    private draw: (lang: Lang) => Drawn<K>,
    lang: Lang,
    private anisotropy = 4,
  ) {
    this.lang = lang;
    this.a = this.build(lang);
    this.b = this.a;
  }

  private build(lang: Lang): TextureSet<K> {
    const drawn = this.draw(lang);
    const out = {} as TextureSet<K>;
    (Object.keys(drawn) as K[]).forEach((k) => {
      const t = new THREE.CanvasTexture(drawn[k].canvas);
      if (drawn[k].srgb) t.colorSpace = THREE.SRGBColorSpace;
      t.anisotropy = this.anisotropy;
      out[k] = t;
    });
    return out;
  }

  private free(set: TextureSet<K>) {
    (Object.values(set) as THREE.CanvasTexture[]).forEach((t) => t.dispose());
  }

  setLang(lang: Lang, duration = 0.7) {
    if (lang === this.lang) return;
    this.lang = lang;
    this.tween?.progress(1); // finish any fade in flight first
    this.b = this.build(lang);
    this.mix.value = 0;
    this.tween = gsap.to(this.mix, {
      value: 1,
      duration,
      ease: "power2.inOut",
      onComplete: () => {
        const old = this.a;
        this.a = this.b;
        this.mix.value = 0;
        if (old !== this.a) this.free(old);
        this.tween = null;
      },
    });
  }

  dispose() {
    this.tween?.kill();
    this.free(this.a);
    if (this.b !== this.a) this.free(this.b);
  }
}
