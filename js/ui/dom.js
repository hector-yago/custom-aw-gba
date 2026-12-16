// Utilidades DOM: construir nodos sin innerHTML (todo texto va como texto).
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs ?? {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (k === 'style' && typeof v === 'object') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) el.append(k.nodeType ? k : document.createTextNode(String(k)));
  return el;
}
import { portraitURL } from '../render/portraits.js';
export const portraitImg = (faction, px = 48, idx = 0) => h('img', { class: 'portrait', src: portraitURL(faction, idx ?? 0), width: px, height: px, alt: '' });
export const $ = (s, r = document) => r.querySelector(s);
export const money = (n) => `${n.toLocaleString('es-ES')} ₡`;
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let toastT;
export function toast(msg, ms = 1800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}
/** Navegación con teclado por los controles de un contenedor (flechas / WASD). Devuelve true si movió el foco. */
export function navFocus(e, root) {
  const el = document.activeElement, inField = !!el?.matches?.('select,input');
  const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  let step = 0;
  if (k === 'ArrowDown' || k === 'ArrowUp') step = k === 'ArrowDown' ? 1 : -1;
  else if (!inField) step = { s: 1, d: 1, ArrowRight: 1, w: -1, a: -1, ArrowLeft: -1 }[k] ?? 0;
  if (!step) return false;
  const items = [...root.querySelectorAll('button:not([disabled]),select,input:not([type=file])')].filter((n) => n.offsetParent !== null);
  if (!items.length) return false;
  e.preventDefault();
  const i = items.indexOf(el);
  items[i < 0 ? (step > 0 ? 0 : items.length - 1) : (i + step + items.length) % items.length].focus();
  return true;
}
