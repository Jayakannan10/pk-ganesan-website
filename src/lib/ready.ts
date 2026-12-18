"use client";

// The loader calls markReady() as its curtain starts to lift; intros wait for it.
let ready = false;
const queue: (() => void)[] = [];

export function onReady(fn: () => void) {
  if (ready) fn();
  else queue.push(fn);
  return () => {
    const i = queue.indexOf(fn);
    if (i >= 0) queue.splice(i, 1);
  };
}

export function markReady() {
  if (ready) return;
  ready = true;
  queue.splice(0).forEach((fn) => fn());
}
