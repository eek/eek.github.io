#!/usr/bin/env node
/**
 * Code-generated Open Graph (1200x630 PNG) image generator for eek.ro.
 *
 * Uses pure HTML + CSS + procedural 3D/geometric SVG rendered via headless Chrome
 * with the site's exact Newsreader + IBM Plex Mono typography and palette.
 * Zero external npm dependencies.
 *
 * Usage:
 *   node scripts/gen-og.mjs                              # regenerate all site OG cards
 *   node scripts/gen-og.mjs --only 1-5b-part-1           # regenerate one built-in card
 *   node scripts/gen-og.mjs --post _posts/foo.markdown   # generate card for any Jekyll post
 *     [--art genesis|orbital|wave|frames] [--theme dark|light] [--out assets/img/og-foo.png]
 */

import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, '..');
const IMG_DIR = path.join(REPO_ROOT, 'assets', 'img');

const WIDTH = 1200;
const HEIGHT = 630;

const FONTS_CSS =
  'https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:ital,wght@0,400;0,500;0,600;1,400&family=Newsreader:ital,opsz,wght@0,6..72,400..600;1,6..72,400..500&display=swap';

// Exact vector mascot paths from favicon.svg / _layouts/default.html
const ROBOT_SVG_PATHS = `
  <path fill="#FAF8F5" d="M650.551 290.88c-4.471-1.298-9.164-2.151-13.822-2.489-50.809-3.707-101.6-8.178-152.471-10.622-58.889-2.844-117.867-4.364-176.827-5.102-7.458-.098-18.693 6.338-21.52 12.711-3.013 6.764-1.209 21.058 3.938 25.058 15.36 11.956 32.596 27.04 50.516 29.218 77.191 9.369 154.889 14.56 232.409 21.271.08-1.262 47.271-2.738 70.684-4.089 20.942-1.218 35.689-17.956 36.436-38.889.702-19.983-15.13-22.934-29.343-27.067zm-312.8-106.409c-.133-30.969-27.796-56.48-61.422-56.631-34.231-.16-63.147 26.809-62.24 58.044.907 31.191 28.418 55.431 62.64 55.182 34.018-.248 61.147-25.404 61.022-56.595zm-57.475 30.418c-15.644.018-29.796-13.822-30.124-29.458-.356-16.72 13.893-30.498 31.049-30.027 16.462.453 28.933 13.493 28.684 29.982-.258 16.258-13.529 29.485-29.609 29.503zm449.306-71.156c-36.24-.222-65.458 25.6-66.453 58.756-1.04 34.667 27.111 62.089 64.32 62.658 37.378.569 67.084-25.529 67.787-59.538.711-33.813-28.827-61.653-65.654-61.876zm3.378 92.871c-17.636-.311-32.036-15.049-31.68-32.418.347-17.067 15.84-32.036 32.809-31.716 17.52.347 31.484 15.031 31.218 32.836-.276 17.938-14.4 31.618-32.347 31.298z"/>
  <path fill="#DA4939" d="M813.138 139.929c-8.827-37.893-20.142-47.12-59.582-50.382-99.583-8.258-199.236-15.449-298.863-23.067-.08 2.089-141.058 5.218-211.431 6.702-34.72.738-41.36 7.324-49.662 41.102-16.56 67.369-18.436 135.44-4.569 203.502 8.684 42.622 19.111 51.787 62.72 57.28 150.098 18.916 300.853 23.964 451.964 19.716 18.036-.507 35.973-4.071 54.018-5.307 22.32-1.529 34.942-14 42.409-33.964 26.436-70.569 30-142.684 12.996-215.582zM210.08 183.893c-.898-31.236 28.018-58.204 62.24-58.044 33.618.16 61.289 25.662 61.422 56.631.133 31.191-26.996 56.347-61.022 56.596-34.222.24-61.733-24-62.64-55.183zm429.369 170.943c-23.413 1.36-70.604 2.836-70.684 4.089-77.52-6.711-155.209-11.893-232.409-21.271-17.92-2.178-35.156-17.262-50.516-29.218-5.147-4.009-6.951-18.302-3.938-25.058 2.827-6.373 14.071-12.809 21.52-12.711 58.96.738 117.938 2.249 176.827 5.102 50.88 2.444 101.671 6.916 152.471 10.622 4.649.338 9.351 1.191 13.822 2.489 14.222 4.133 30.053 7.076 29.333 27.067-.746 20.942-15.484 37.671-36.426 38.889zm84.009-91.689c-37.218-.569-65.369-27.991-64.32-62.658.987-33.147 30.204-58.978 66.453-58.756 36.827.222 66.365 28.062 65.662 61.876-.711 34.009-30.417 60.107-67.795 59.538z"/>
  <path fill="#40BAEA" d="M522.775 552.225c-2.711.01-7.278 3.784-7.793 6.52-2.436 12.924-3.769 26.059-5.491 39.118.24.03.474.06.709.085-.349 4.133-.864 8.257-1.028 12.395-.394 9.829 6.2 10.443 13.618 10.453 7.448.015 14.407-.754 13.573-10.468-1.483-17.248-3.32-34.48-5.821-51.603-.393-2.656-5.081-6.505-7.767-6.5zm-100.66 6.575c-.519-2.746-5.022-6.575-7.683-6.57-2.751.01-7.538 3.804-7.902 6.425-2.421 17.507-4.128 35.129-5.446 52.761-.2 2.661 2.521 7.698 4.413 7.967 6.125.874 13.169 1.568 18.486-.779 2.716-1.198 2.706-9.006 3.509-13.888.349-2.157-.359-4.478-.589-6.734.24-.03.479-.06.724-.095-1.738-13.053-3.081-26.173-5.512-39.087z"/>
  <path fill="#DA4939" d="M734.089 172.462c-16.969-.329-32.462 14.649-32.809 31.716-.356 17.369 14.044 32.107 31.68 32.418 17.947.32 32.071-13.351 32.347-31.298.266-17.805-13.698-32.489-31.218-32.836zm-452.898-17.058c-17.156-.471-31.404 13.307-31.049 30.027.338 15.636 14.48 29.476 30.124 29.458 16.089-.018 29.36-13.244 29.6-29.511.258-16.489-12.213-29.52-28.675-29.974z"/>
  <path fill="#40BAEA" d="M561.699 438.7c-1.772-11.042-7.623-16.753-18.546-17.233-41.339-1.802-82.684-3.499-124.028-5.207-9.799-.404-15.036 4.498-17.472 13.933-7.947 30.811-12.32 61.977-11.846 93.866.155 10.488 4.004 16.109 14.782 17.108 30.726 2.855 92.234 7.074 92.289 6.065 15.446 0 30.891.195 46.327-.065 11.327-.185 17.447-5.951 19.764-17.472 6.133-30.51 3.592-60.698-1.27-90.995z"/>
`;

function robotBadgeSvg(theme, size = 44) {
  if (theme === 'dark') {
    return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
      <rect width="100" height="100" rx="22" fill="#232736" stroke="rgba(240,236,228,0.12)" stroke-width="2"/>
      <g transform="translate(10, 17) scale(0.11976)"><g transform="translate(-166, -60)">${ROBOT_SVG_PATHS}</g></g>
    </svg>`;
  }
  return `<svg width="${size}" height="${size}" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
    <rect width="100" height="100" rx="22" fill="#272935"/>
    <g transform="translate(10, 17) scale(0.11976)"><g transform="translate(-166, -60)">${ROBOT_SVG_PATHS}</g></g>
  </svg>`;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function fmt(n) {
  return Number(n).toFixed(2);
}

// Deterministic hash -> PRNG for seeded post variations
function hashSeed(str) {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// ---------------------------------------------------------------------------
// Procedural Artwork 1: Genesis 3D Physics Rollout (1.5B: Part 1)
// ---------------------------------------------------------------------------
function renderGenesisArt(seedStr = '1-5b-part-1') {
  const W = 490;
  const H = 510;
  const cx = 228;
  const cy = 286;
  const scale = 675;

  // Perspective camera pitched slightly down onto the Genesis floor (y = 0)
  const camY = 1.48;
  const camZ = 5.85;
  const pitch = 0.14;
  const cosP = Math.cos(pitch);
  const sinP = Math.sin(pitch);

  function project(x, y, z) {
    const dy = y - camY;
    const dz0 = camZ - z;
    // Rotate around X by pitch
    const ry = dy * cosP + dz0 * sinP;
    const rz = -dy * sinP + dz0 * cosP;
    const dz = Math.max(0.6, rz);
    const f = scale / dz;
    return { x: cx + x * f, y: cy - ry * f, z: rz, f };
  }

  function rotatePoint(pt, rx, ry) {
    const cosY = Math.cos(ry);
    const sinY = Math.sin(ry);
    const cosX = Math.cos(rx);
    const sinX = Math.sin(rx);
    const x1 = pt[0] * cosY - pt[2] * sinY;
    const z1 = pt[0] * sinY + pt[2] * cosY;
    const y2 = pt[1] * cosX - z1 * sinX;
    const z2 = pt[1] * sinX + z1 * cosX;
    return [x1, y2, z2];
  }

  const layers = [];

  // 1. Perspective Genesis floor grid (y = 0)
  const gridLines = [];
  for (let i = -5; i <= 5; i++) {
    const a = project(i * 0.65, 0, -2.6);
    const b = project(i * 0.65, 0, 2.1);
    const alpha = Math.max(0.05, 0.16 - Math.abs(i) * 0.02);
    gridLines.push(
      `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(b.x)}" y2="${fmt(b.y)}" stroke="#f0ece4" stroke-opacity="${alpha.toFixed(3)}" stroke-width="1"/>`
    );
  }
  for (let j = -4; j <= 3; j++) {
    const z = j * 0.62;
    const a = project(-3.25, 0, z);
    const b = project(3.25, 0, z);
    const alpha = Math.max(0.05, 0.15 - Math.abs(j + 0.5) * 0.02);
    gridLines.push(
      `<line x1="${fmt(a.x)}" y1="${fmt(a.y)}" x2="${fmt(b.x)}" y2="${fmt(b.y)}" stroke="#f0ece4" stroke-opacity="${alpha.toFixed(3)}" stroke-width="1"/>`
    );
  }

  // Floor coordinate crosshairs at a few intersections
  for (let ix = -2; ix <= 2; ix++) {
    for (let iz = -2; iz <= 1; iz++) {
      const p = project(ix * 0.65, 0, iz * 0.62);
      gridLines.push(
        `<path d="M${fmt(p.x - 3)} ${fmt(p.y)}h6M${fmt(p.x)} ${fmt(p.y - 3)}v6" stroke="#f0ece4" stroke-opacity="0.20" stroke-width="0.9"/>`
      );
    }
  }
  layers.push(`<g clip-path="url(#genesisFloorFade)" mask="url(#floorRadialMask)">${gridLines.join('')}</g>`);

  // 2. Impact ripple rings on Genesis floor around bounce point (-0.82, 0, 0.38)
  const bounceX = -0.82;
  const bounceZ = 0.38;
  const rippleSpecs = [
    { r: 0.24, color: '#f27c6e', op: 0.72, w: 1.5, dash: '' },
    { r: 0.52, color: '#f27c6e', op: 0.42, w: 1.2, dash: '' },
    { r: 0.88, color: '#6ee7a0', op: 0.34, w: 1.1, dash: '4 4' },
    { r: 1.26, color: '#6ee7a0', op: 0.18, w: 0.9, dash: '2 5' },
  ];
  const rippleEls = rippleSpecs.map((spec) => {
    const pts = [];
    for (let k = 0; k <= 48; k++) {
      const ang = (Math.PI * 2 * k) / 48;
      const p = project(bounceX + Math.cos(ang) * spec.r, 0.01, bounceZ + Math.sin(ang) * spec.r);
      pts.push(`${k === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`);
    }
    const dashAttr = spec.dash ? ` stroke-dasharray="${spec.dash}"` : '';
    return `<path d="${pts.join('')}Z" fill="none" stroke="${spec.color}" stroke-opacity="${spec.op}" stroke-width="${spec.w}"${dashAttr}/>`;
  });
  const bounceFloorPt = project(bounceX, 0.01, bounceZ);
  rippleEls.push(
    `<circle cx="${fmt(bounceFloorPt.x)}" cy="${fmt(bounceFloorPt.y)}" r="3.5" fill="#f27c6e"/>`
  );
  layers.push(`<g>${rippleEls.join('')}</g>`);

  // 3. Parabolic rollout trajectory (incoming drop -> bounce -> hero sphere -> future ghosts t+1, t+2)
  // Parametric path: bounce at s=0 (-0.78, 0.02, 0.38), apex near hero sphere s=0.45
  function arcPos(s) {
    const x = -0.82 + s * 1.94;
    const z = 0.38 - s * 0.88;
    const y = Math.max(0.02, 4 * 1.48 * s * (1 - s * 0.88) + 0.02);
    return [x, y, z];
  }

  // Incoming drop trail before bounce
  const preBouncePts = [];
  for (let i = 0; i <= 18; i++) {
    const u = i / 18; // 0 = high left, 1 = bounce point
    const x = -1.62 + u * 0.8;
    const z = 0.72 - u * 0.34;
    const y = 2.05 * (1 - u) * (1 - u) + 0.02;
    const p = project(x, y, z);
    preBouncePts.push(`${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`);
  }

  // Post-bounce rollout arc
  const postArcPts = [];
  for (let i = 0; i <= 42; i++) {
    const s = (i / 42) * 1.06;
    const [x, y, z] = arcPos(s);
    const p = project(x, y, z);
    postArcPts.push(`${i === 0 ? 'M' : 'L'}${fmt(p.x)} ${fmt(p.y)}`);
  }

  layers.push(`
    <path d="${preBouncePts.join('')}" fill="none" stroke="#f27c6e" stroke-opacity="0.34" stroke-width="1.3" stroke-dasharray="3 5"/>
    <path d="${postArcPts.join('')}" fill="none" stroke="#40baea" stroke-opacity="0.65" stroke-width="1.6" stroke-dasharray="5 5"/>
  `);

  // Positions of hero sphere and 2 future rollout ghosts
  const heroPos = arcPos(0.45);
  const ghost1Pos = arcPos(0.76);
  const ghost2Pos = arcPos(0.98);
  const radius = 0.76;

  // Vertical elevation drop-lines to Genesis floor (gives crisp 3D spatial grounding)
  const dropLines = [
    { pos: heroPos, color: '#f27c6e', op: 0.42, label: 't0' },
    { pos: ghost1Pos, color: '#40baea', op: 0.34, label: 't+1' },
    { pos: ghost2Pos, color: '#40baea', op: 0.22, label: 't+2' },
  ].map(({ pos, color, op, label }) => {
    const top = project(pos[0], pos[1], pos[2]);
    const bot = project(pos[0], 0, pos[2]);
    return `
      <line x1="${fmt(top.x)}" y1="${fmt(top.y)}" x2="${fmt(bot.x)}" y2="${fmt(bot.y)}" stroke="${color}" stroke-opacity="${op}" stroke-width="1" stroke-dasharray="2 4"/>
      <circle cx="${fmt(bot.x)}" cy="${fmt(bot.y)}" r="2.6" fill="${color}" fill-opacity="${Math.min(0.85, op + 0.25)}"/>
      <text x="${fmt(bot.x + 7)}" y="${fmt(bot.y + 4)}" fill="${color}" fill-opacity="${Math.min(0.9, op + 0.35)}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="500">${label}</text>
    `;
  });
  layers.push(`<g>${dropLines.join('')}</g>`);

  // Soft floor contact shadow directly under hero sphere
  const heroFloor = project(heroPos[0], 0.01, heroPos[2]);
  layers.push(
    `<ellipse cx="${fmt(heroFloor.x)}" cy="${fmt(heroFloor.y)}" rx="52" ry="15" fill="url(#heroShadow)"/>`
  );

  // Helper to build a depth-shaded 3D wireframe sphere
  function buildWireSphereSvg(center, rad, rx, ry, opts) {
    const latCount = opts.lat || 8;
    const lonCount = opts.lon || 14;
    const segs = [];
    const frontNodes = [];

    // Latitude rings
    for (let i = 1; i < latCount; i++) {
      const phi = (Math.PI * i) / latCount;
      const isEquator = i === Math.floor(latCount / 2);
      const steps = 40;
      for (let j = 0; j < steps; j++) {
        const t0 = (Math.PI * 2 * j) / steps;
        const t1 = (Math.PI * 2 * (j + 1)) / steps;
        const a3 = rotatePoint([Math.sin(phi) * Math.cos(t0), Math.cos(phi), Math.sin(phi) * Math.sin(t0)], rx, ry);
        const b3 = rotatePoint([Math.sin(phi) * Math.cos(t1), Math.cos(phi), Math.sin(phi) * Math.sin(t1)], rx, ry);
        const midZ = (a3[2] + b3[2]) * 0.5; // +1 = toward camera, -1 = away
        const p0 = project(center[0] + a3[0] * rad, center[1] + a3[1] * rad, center[2] + a3[2] * rad);
        const p1 = project(center[0] + b3[0] * rad, center[1] + b3[1] * rad, center[2] + b3[2] * rad);
        const isFront = midZ >= -0.05;
        segs.push({
          depth: (p0.z + p1.z) * 0.5,
          el: `<line x1="${fmt(p0.x)}" y1="${fmt(p0.y)}" x2="${fmt(p1.x)}" y2="${fmt(p1.y)}" stroke="${
            isEquator && opts.equatorColor && isFront ? opts.equatorColor : opts.color
          }" stroke-opacity="${(isFront ? opts.frontOp : opts.backOp).toFixed(3)}" stroke-width="${
            isFront ? (isEquator && opts.equatorColor ? opts.frontW + 0.35 : opts.frontW) : opts.backW
          }" stroke-linecap="round"/>`,
        });
      }
    }

    // Longitude meridians
    for (let j = 0; j < lonCount / 2; j++) {
      const theta = (Math.PI * j) / (lonCount / 2);
      const steps = 36;
      for (let i = 0; i < steps; i++) {
        const phi0 = (Math.PI * 2 * i) / steps;
        const phi1 = (Math.PI * 2 * (i + 1)) / steps;
        const a3 = rotatePoint([Math.sin(phi0) * Math.cos(theta), Math.cos(phi0), Math.sin(phi0) * Math.sin(theta)], rx, ry);
        const b3 = rotatePoint([Math.sin(phi1) * Math.cos(theta), Math.cos(phi1), Math.sin(phi1) * Math.sin(theta)], rx, ry);
        const midZ = (a3[2] + b3[2]) * 0.5;
        const p0 = project(center[0] + a3[0] * rad, center[1] + a3[1] * rad, center[2] + a3[2] * rad);
        const p1 = project(center[0] + b3[0] * rad, center[1] + b3[1] * rad, center[2] + b3[2] * rad);
        const isFront = midZ >= -0.05;
        segs.push({
          depth: (p0.z + p1.z) * 0.5,
          el: `<line x1="${fmt(p0.x)}" y1="${fmt(p0.y)}" x2="${fmt(p1.x)}" y2="${fmt(p1.y)}" stroke="${opts.color}" stroke-opacity="${(
            isFront ? opts.frontOp * 0.92 : opts.backOp
          ).toFixed(3)}" stroke-width="${isFront ? opts.frontW : opts.backW}" stroke-linecap="round"/>`,
        });
      }
    }

    // Optional front-facing vertex intersection nodes
    if (opts.nodes) {
      for (let i = 1; i < latCount; i++) {
        const phi = (Math.PI * i) / latCount;
        for (let j = 0; j < lonCount; j++) {
          const theta = (Math.PI * 2 * j) / lonCount;
          const v = rotatePoint([Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta)], rx, ry);
          if (v[2] > 0.28) {
            const p = project(center[0] + v[0] * rad, center[1] + v[1] * rad, center[2] + v[2] * rad);
            const nodeOp = (0.35 + v[2] * 0.55).toFixed(2);
            frontNodes.push(
              `<circle cx="${fmt(p.x)}" cy="${fmt(p.y)}" r="${opts.nodeR || 1.7}" fill="${opts.nodeColor || '#faf8f5'}" fill-opacity="${nodeOp}"/>`
            );
          }
        }
      }
    }

    // Sort far -> near (larger camera depth z first)
    segs.sort((a, b) => b.depth - a.depth);
    return segs.map((s) => s.el).join('') + frontNodes.join('');
  }

  // 4. Future rollout ghost spheres (farther first)
  layers.push(
    `<g>${buildWireSphereSvg(ghost2Pos, radius * 0.88, 0.32, -0.05, {
      lat: 6,
      lon: 10,
      color: '#40baea',
      frontOp: 0.24,
      backOp: 0.08,
      frontW: 0.95,
      backW: 0.65,
    })}</g>`
  );
  layers.push(
    `<g>${buildWireSphereSvg(ghost1Pos, radius * 0.93, 0.34, -0.24, {
      lat: 6,
      lon: 10,
      color: '#40baea',
      frontOp: 0.42,
      backOp: 0.13,
      frontW: 1.15,
      backW: 0.75,
    })}</g>`
  );

  // 5. Volumetric radial glow behind hero sphere
  const heroCenter = project(heroPos[0], heroPos[1], heroPos[2]);
  const heroScreenR = radius * heroCenter.f;
  layers.push(`
    <circle cx="${fmt(heroCenter.x)}" cy="${fmt(heroCenter.y)}" r="${fmt(heroScreenR * 1.55)}" fill="url(#heroSphereGlow)"/>
    <circle cx="${fmt(heroCenter.x)}" cy="${fmt(heroCenter.y)}" r="${fmt(heroScreenR * 0.98)}" fill="url(#heroSphereFill)"/>
  `);

  // 6. Hero wireframe sphere (seeded slight rotation variation for custom posts)
  const rng = mulberry32(hashSeed(seedStr));
  const rx = 0.34 + (rng() - 0.5) * 0.08;
  const ry = -0.44 + (rng() - 0.5) * 0.14;
  layers.push(
    `<g>${buildWireSphereSvg(heroPos, radius, rx, ry, {
      lat: 8,
      lon: 14,
      color: '#f27c6e',
      equatorColor: '#6ee7a0',
      frontOp: 0.86,
      backOp: 0.19,
      frontW: 1.45,
      backW: 0.8,
      nodes: true,
      nodeR: 1.75,
      nodeColor: '#fff5f0',
    })}</g>`
  );

  // 7. Subtle outer viewfinder corner ticks + quiet telemetry HUD
  const hud = `
    <g stroke="#f0ece4" stroke-opacity="0.18" stroke-width="1" fill="none">
      <path d="M14 28V14h14"/>
      <path d="M${W - 14} 28V14h-14"/>
      <path d="M14 ${H - 28}v14h14"/>
      <path d="M${W - 14} ${H - 28}v14h-14"/>
    </g>
    <text x="${W - 30}" y="32" text-anchor="end" fill="#8b92a8" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.08em">GENESIS.SIM // K=3 ROLLOUT</text>
    <text x="30" y="${H - 24}" fill="#6ee7a0" fill-opacity="0.86" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.06em">PREDICTION_ERR: 0.000</text>
    <text x="${W - 30}" y="${H - 24}" text-anchor="end" fill="#8b92a8" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.06em">DROP #10,000</text>
  `;

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="heroSphereGlow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#f27c6e" stop-opacity="0.22"/>
        <stop offset="52%" stop-color="#40baea" stop-opacity="0.07"/>
        <stop offset="100%" stop-color="#14161e" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="heroSphereFill" cx="38%" cy="34%" r="65%">
        <stop offset="0%" stop-color="#f27c6e" stop-opacity="0.14"/>
        <stop offset="70%" stop-color="#1b1f2c" stop-opacity="0.30"/>
        <stop offset="100%" stop-color="#14161e" stop-opacity="0.05"/>
      </radialGradient>
      <radialGradient id="heroShadow" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#08090d" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#08090d" stop-opacity="0"/>
      </radialGradient>
      <radialGradient id="floorFadeGrad" cx="52%" cy="68%" r="52%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="1"/>
        <stop offset="70%" stop-color="#ffffff" stop-opacity="0.65"/>
        <stop offset="100%" stop-color="#ffffff" stop-opacity="0"/>
      </radialGradient>
      <mask id="floorRadialMask">
        <rect width="${W}" height="${H}" fill="url(#floorFadeGrad)"/>
      </mask>
      <clipPath id="genesisFloorFade">
        <rect x="8" y="8" width="${W - 16}" height="${H - 16}" rx="4"/>
      </clipPath>
    </defs>
    ${layers.join('\n')}
    ${hud}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Procedural Artwork 2: Parametric Topographic Plotter Surface (og-default)
// ---------------------------------------------------------------------------
function renderWaveSurfaceArt(seedStr = 'eek-default', theme = 'light') {
  const W = 460;
  const H = 490;
  const isDark = theme === 'dark';
  const paperFill = isDark ? '#14161e' : '#faf8f5';
  const ink = isDark ? '#f0ece4' : '#272935';
  const accent = isDark ? '#f27c6e' : '#b83224';
  const cyan = '#40baea';
  const muted = isDark ? '#8b92a8' : '#7b7870';

  const rng = mulberry32(hashSeed(seedStr));
  const phase = (rng() - 0.5) * 0.7;

  // 26 stacked isometric ridges rendered back -> front with painter's algorithm fill
  const rows = 26;
  const cols = 72;
  const highlightRow = 15;
  const cyanRow = 9;

  function surfaceHeight(u, v) {
    // u in [-1, 1], v in [-1, 1]
    const g1 = Math.exp(-((u + 0.12) ** 2 / 0.24 + (v - 0.05) ** 2 / 0.28));
    const g2 = Math.exp(-((u - 0.48) ** 2 / 0.16 + (v + 0.34) ** 2 / 0.18));
    const g3 = Math.exp(-((u + 0.56) ** 2 / 0.18 + (v + 0.22) ** 2 / 0.22));
    const ripple = 0.28 * Math.cos(u * 5.2 + phase) * Math.exp(-(u * u + v * v) * 1.1);
    return 1.05 * g1 + 0.62 * g2 - 0.28 * g3 + ripple;
  }

  function isoProject(u, v, h) {
    // Tilted orthographic plotter projection
    const x = W * 0.52 + u * 168 - v * 48;
    const y = H * 0.56 + v * 126 + u * 20 - h * 92;
    return [x, y];
  }

  const ridgeEls = [];
  const pinCandidates = [];

  for (let r = 0; r < rows; r++) {
    const v = -1 + (2 * r) / (rows - 1); // -1 back -> +1 front
    const pts = [];
    let bestH = -999;
    let bestPt = null;

    for (let c = 0; c <= cols; c++) {
      const u = -1 + (2 * c) / cols;
      // Smooth envelope so ridges taper cleanly to zero at left/right edges
      const edgeTaper = Math.pow(Math.sin(((c / cols) * Math.PI)), 0.7);
      const h = surfaceHeight(u, v) * edgeTaper;
      const [px, py] = isoProject(u, v, h);
      pts.push([px, py]);
      if (h > bestH) {
        bestH = h;
        bestPt = { x: px, y: py, u, v, h };
      }
    }

    if (r === highlightRow || r === cyanRow) {
      pinCandidates.push({ ...bestPt, r });
    }

    const strokeD = pts.map(([x, y], idx) => `${idx === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`).join('');
    const first = pts[0];
    const last = pts[pts.length - 1];
    // Skirt polygon masks lines behind this ridge
    const fillD = `${strokeD}L${fmt(last[0])} ${fmt(last[1] + 46)}L${fmt(first[0])} ${fmt(first[1] + 46)}Z`;

    const isAccent = r === highlightRow;
    const isCyan = r === cyanRow;
    const baseOp = 0.16 + (r / (rows - 1)) * 0.52;
    const strokeColor = isAccent ? accent : isCyan ? cyan : ink;
    const strokeOp = isAccent ? 0.95 : isCyan ? 0.85 : baseOp;
    const strokeW = isAccent ? 2.15 : isCyan ? 1.6 : 1.05;

    ridgeEls.push(`
      <path d="${fillD}" fill="${paperFill}" fill-opacity="1" stroke="none"/>
      <path d="${strokeD}" fill="none" stroke="${strokeColor}" stroke-opacity="${strokeOp.toFixed(3)}" stroke-width="${strokeW}" stroke-linecap="round" stroke-linejoin="round"/>
    `);
  }

  // Subtle architectural base grid beneath the wave field
  const bgDots = [];
  for (let gx = 36; gx <= W - 28; gx += 26) {
    for (let gy = 48; gy <= H - 48; gy += 26) {
      bgDots.push(`<circle cx="${gx}" cy="${gy}" r="0.9" fill="${ink}" fill-opacity="0.11"/>`);
    }
  }

  // Sampling pins with angled leader lines cleanly clearing all contour lines
  const pins = pinCandidates.map((pt) => {
    const isAccent = pt.r === highlightRow;
    const col = isAccent ? accent : cyan;
    if (isAccent) {
      // Leader goes up-left into open paper space above the left slope
      const lx = pt.x - 46;
      const ly = pt.y - 68;
      return `
        <path d="M${fmt(pt.x)} ${fmt(pt.y)}L${fmt(lx + 18)} ${fmt(ly)}L${fmt(lx)} ${fmt(ly)}" fill="none" stroke="${col}" stroke-opacity="0.72" stroke-width="1.15" stroke-dasharray="2.5 3"/>
        <circle cx="${fmt(pt.x)}" cy="${fmt(pt.y)}" r="4" fill="${paperFill}" stroke="${col}" stroke-width="2"/>
        <circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="2.2" fill="${col}"/>
        <text x="${fmt(lx - 8)}" y="${fmt(ly + 3.5)}" text-anchor="end" fill="${col}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.06em">PEAK 01</text>
      `;
    }
    // Cyan harmonic leader goes up-right into clean upper-right open space
    const lx = pt.x + 36;
    const ly = pt.y - 52;
    return `
      <path d="M${fmt(pt.x)} ${fmt(pt.y)}L${fmt(lx - 14)} ${fmt(ly)}L${fmt(lx)} ${fmt(ly)}" fill="none" stroke="${col}" stroke-opacity="0.78" stroke-width="1.15" stroke-dasharray="2.5 3"/>
      <circle cx="${fmt(pt.x)}" cy="${fmt(pt.y)}" r="3.6" fill="${paperFill}" stroke="${col}" stroke-width="1.9"/>
      <circle cx="${fmt(lx)}" cy="${fmt(ly)}" r="2.2" fill="${col}"/>
      <text x="${fmt(lx + 8)}" y="${fmt(ly + 3.5)}" fill="${col}" font-family="IBM Plex Mono, monospace" font-size="10.5" font-weight="600" letter-spacing="0.06em">HARMONIC</text>
    `;
  });

  // Architectural frame registration ticks
  const frame = `
    <g stroke="${ink}" stroke-opacity="0.18" stroke-width="1" fill="none">
      <path d="M14 28V14h14"/>
      <path d="M${W - 14} 28V14h-14"/>
      <path d="M14 ${H - 28}v14h14"/>
      <path d="M${W - 14} ${H - 28}v14h-14"/>
    </g>
    <text x="${W - 30}" y="32" text-anchor="end" fill="${muted}" font-family="IBM Plex Mono, monospace" font-size="10.5" letter-spacing="0.08em">FIG. 01 // SIGNAL FIELD</text>
    <text x="30" y="${H - 24}" fill="${muted}" font-family="IBM Plex Mono, monospace" font-size="10.5" letter-spacing="0.06em">26 CONTOURS · ISO-ORTHO</text>
  `;

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <g>${bgDots.join('')}</g>
    <g>${ridgeEls.join('')}</g>
    <g>${pins.join('')}</g>
    ${frame}
  </svg>`;
}

// ---------------------------------------------------------------------------
// Procedural Artwork 3: Nocturnal 3D Orbital Astrolabe (/sci-fi/)
// ---------------------------------------------------------------------------
function renderOrbitalArt(seedStr = 'sci-fi') {
  const W = 480;
  const H = 500;
  const cx = 240;
  const cy = 252;
  const scale = 735;
  const camZ = 5.4;

  const rng = mulberry32(hashSeed(seedStr));
  const spinOffset = (rng() - 0.5) * 0.4;

  function project(x, y, z) {
    const dz = Math.max(0.8, camZ - z);
    const f = scale / dz;
    return { x: cx + x * f, y: cy - y * f, z: dz };
  }

  function rot3(pt, rx, ry, rz) {
    let [x, y, z] = pt;
    // Rotate Z
    let c = Math.cos(rz), s = Math.sin(rz);
    [x, y] = [x * c - y * s, x * s + y * c];
    // Rotate X
    c = Math.cos(rx); s = Math.sin(rx);
    [y, z] = [y * c - z * s, y * s + z * c];
    // Rotate Y
    c = Math.cos(ry); s = Math.sin(ry);
    [x, z] = [x * c - z * s, x * s + z * c];
    return [x, y, z];
  }

  const parts = [];

  // Background starfield / precision coordinate dust
  for (let i = 0; i < 42; i++) {
    const sx = 24 + rng() * (W - 48);
    const sy = 24 + rng() * (H - 48);
    const r = 0.7 + rng() * 1.25;
    const op = 0.12 + rng() * 0.34;
    parts.push(`<circle cx="${fmt(sx)}" cy="${fmt(sy)}" r="${fmt(r)}" fill="#f0ece4" fill-opacity="${op.toFixed(2)}"/>`);
  }

  // Outer graduated azimuth ring (flat in screen plane)
  const outerR = 198;
  parts.push(`<circle cx="${cx}" cy="${cy}" r="${outerR}" fill="none" stroke="#f0ece4" stroke-opacity="0.11" stroke-width="1"/>`);
  for (let deg = 0; deg < 360; deg += 5) {
    const rad = (deg * Math.PI) / 180;
    const major = deg % 30 === 0;
    const r0 = outerR - (major ? 8 : 3.5);
    const r1 = outerR;
    parts.push(
      `<line x1="${fmt(cx + Math.cos(rad) * r0)}" y1="${fmt(cy + Math.sin(rad) * r0)}" x2="${fmt(cx + Math.cos(rad) * r1)}" y2="${fmt(
        cy + Math.sin(rad) * r1
      )}" stroke="#f0ece4" stroke-opacity="${major ? 0.28 : 0.12}" stroke-width="${major ? 1.2 : 0.8}"/>`
    );
  }

  // Helper: 3D tilted orbital ellipse with back/front depth contrast
  const segs = [];
  function addOrbit(rxA, ryB, rotX, rotY, rotZ, color, frontOp, backOp, width, dash = '') {
    const steps = 80;
    for (let i = 0; i < steps; i++) {
      const t0 = (Math.PI * 2 * i) / steps;
      const t1 = (Math.PI * 2 * (i + 1)) / steps;
      const a = rot3([Math.cos(t0) * rxA, Math.sin(t0) * ryB, 0], rotX, rotY, rotZ);
      const b = rot3([Math.cos(t1) * rxA, Math.sin(t1) * ryB, 0], rotX, rotY, rotZ);
      const p0 = project(a[0], a[1], a[2]);
      const p1 = project(b[0], b[1], b[2]);
      const isFront = (a[2] + b[2]) * 0.5 >= 0;
      const dashAttr = dash ? ` stroke-dasharray="${dash}"` : '';
      segs.push({
        depth: (p0.z + p1.z) * 0.5,
        el: `<line x1="${fmt(p0.x)}" y1="${fmt(p0.y)}" x2="${fmt(p1.x)}" y2="${fmt(p1.y)}" stroke="${color}" stroke-opacity="${(
          isFront ? frontOp : backOp
        ).toFixed(3)}" stroke-width="${isFront ? width : width * 0.7}"${dashAttr}/>`,
      });
    }
  }

  // Nested astrolabe rings
  addOrbit(1.42, 1.42, 1.18, 0.25 + spinOffset, 0.1, '#f0ece4', 0.24, 0.08, 1.0);
  addOrbit(1.26, 1.26, 0.42, -0.78 + spinOffset, 0.35, '#40baea', 0.58, 0.16, 1.35);
  addOrbit(1.48, 1.02, 1.02, 0.52 + spinOffset, -0.22, '#f27c6e', 0.85, 0.22, 1.8);
  addOrbit(1.06, 1.06, -0.88, 0.4 + spinOffset, 0.5, '#6ee7a0', 0.44, 0.14, 1.15, '4 5');
  addOrbit(0.76, 0.76, 1.32, -0.35 + spinOffset, 0.15, '#f0ece4', 0.32, 0.1, 1.0);

  // Central wireframe octahedron core
  const octR = 0.46;
  const octVerts = [
    [octR, 0, 0], [-octR, 0, 0],
    [0, octR, 0], [0, -octR, 0],
    [0, 0, octR], [0, 0, -octR],
  ].map((v) => rot3(v, 0.52, 0.65 + spinOffset, 0.18));
  const octEdges = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  for (const [i, j] of octEdges) {
    const a = octVerts[i];
    const b = octVerts[j];
    const p0 = project(a[0], a[1], a[2]);
    const p1 = project(b[0], b[1], b[2]);
    const isFront = (a[2] + b[2]) * 0.5 >= 0;
    segs.push({
      depth: (p0.z + p1.z) * 0.5,
      el: `<line x1="${fmt(p0.x)}" y1="${fmt(p0.y)}" x2="${fmt(p1.x)}" y2="${fmt(p1.y)}" stroke="#f0ece4" stroke-opacity="${
        isFront ? 0.72 : 0.22
      }" stroke-width="${isFront ? 1.35 : 0.85}"/>`,
    });
  }

  // Orbiting satellite nodes on the vermilion & cyan tracks
  const sat1 = rot3([Math.cos(0.75) * 1.48, Math.sin(0.75) * 1.02, 0], 1.02, 0.52 + spinOffset, -0.22);
  const sat1p = project(sat1[0], sat1[1], sat1[2]);
  const sat2 = rot3([Math.cos(2.45) * 1.26, Math.sin(2.45) * 1.26, 0], 0.42, -0.78 + spinOffset, 0.35);
  const sat2p = project(sat2[0], sat2[1], sat2[2]);

  segs.sort((a, b) => b.depth - a.depth);

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <radialGradient id="astrolabeCore" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#f27c6e" stop-opacity="0.24"/>
        <stop offset="45%" stop-color="#40baea" stop-opacity="0.09"/>
        <stop offset="100%" stop-color="#14161e" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="180" fill="url(#astrolabeCore)"/>
    <g>${parts.join('')}</g>
    <g>${segs.map((s) => s.el).join('')}</g>
    <circle cx="${cx}" cy="${cy}" r="4.5" fill="#6ee7a0"/>
    <circle cx="${cx}" cy="${cy}" r="11" fill="none" stroke="#6ee7a0" stroke-opacity="0.35" stroke-width="1"/>
    <circle cx="${fmt(sat1p.x)}" cy="${fmt(sat1p.y)}" r="6" fill="#f27c6e"/>
    <circle cx="${fmt(sat1p.x)}" cy="${fmt(sat1p.y)}" r="13" fill="none" stroke="#f27c6e" stroke-opacity="0.38" stroke-width="1.2"/>
    <circle cx="${fmt(sat2p.x)}" cy="${fmt(sat2p.y)}" r="4.2" fill="#40baea"/>
    <g stroke="#f0ece4" stroke-opacity="0.18" stroke-width="1" fill="none">
      <path d="M14 28V14h14"/>
      <path d="M${W - 14} 28V14h-14"/>
      <path d="M14 ${H - 28}v14h14"/>
      <path d="M${W - 14} ${H - 28}v14h-14"/>
    </g>
    <text x="${W - 30}" y="32" text-anchor="end" fill="#8b92a8" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.08em">ASTROLABE // SPECULATIVE</text>
    <text x="30" y="${H - 24}" fill="#f27c6e" fill-opacity="0.86" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.06em">SERIAL 01 · 1.5B</text>
    <text x="${W - 30}" y="${H - 24}" text-anchor="end" fill="#8b92a8" font-family="IBM Plex Mono, monospace" font-size="11" letter-spacing="0.06em">5 ORBITS · CORE</text>
  </svg>`;
}

// ---------------------------------------------------------------------------
// Procedural Artwork 4: Isometric Video-Frame Tensor Stack (/about/)
// ---------------------------------------------------------------------------
function renderVideoFramesArt(seedStr = 'about') {
  const W = 460;
  const H = 490;
  const ink = '#272935';
  const accent = '#b83224';
  const cyan = '#40baea';
  const paper = '#faf8f5';
  const muted = '#7b7870';

  // Axonometric projection of 4 16:9 video frames receding along temporal axis t
  // Frame local coords: u in [0, 1] (width), v in [0, 1] (height), t in [0, 3] (frame index)
  const frameW = 228;
  const frameH = 132;
  const skewX = 0.28; // subtle isometric tilt
  const skewY = -0.22;

  function framePt(u, v, t) {
    // t = 0 is back-top-right, t = 3 is front-bottom-left
    const originX = 165 - t * 34;
    const originY = 104 + t * 62;
    const x = originX + u * frameW + v * frameH * skewX;
    const y = originY + u * frameW * skewY + v * frameH;
    return [x, y];
  }

  function quadPath(u0, v0, u1, v1, t) {
    const p0 = framePt(u0, v0, t);
    const p1 = framePt(u1, v0, t);
    const p2 = framePt(u1, v1, t);
    const p3 = framePt(u0, v1, t);
    return `M${fmt(p0[0])} ${fmt(p0[1])}L${fmt(p1[0])} ${fmt(p1[1])}L${fmt(p2[0])} ${fmt(p2[1])}L${fmt(p3[0])} ${fmt(p3[1])}Z`;
  }

  // Tracked object bounding box moves across historical frames t-3..t-1 into active hero frame t0 (front)
  const boxes = [
    { u0: 0.16, v0: 0.20, u1: 0.42, v1: 0.56, label: 't-3' },
    { u0: 0.27, v0: 0.24, u1: 0.54, v1: 0.62, label: 't-2' },
    { u0: 0.38, v0: 0.25, u1: 0.66, v1: 0.65, label: 't-1' },
    { u0: 0.48, v0: 0.23, u1: 0.78, v1: 0.66, label: 't0' },
  ];

  // Subtle background dot grid
  const dots = [];
  for (let gx = 32; gx <= W - 24; gx += 26) {
    for (let gy = 44; gy <= H - 44; gy += 26) {
      dots.push(`<circle cx="${gx}" cy="${gy}" r="0.9" fill="${ink}" fill-opacity="0.11"/>`);
    }
  }

  // Temporal optical-flow rays connecting tracked bounding box corners across frames
  const flowLines = [];
  const corners = [
    (b) => [b.u0, b.v0],
    (b) => [b.u1, b.v0],
    (b) => [b.u1, b.v1],
    (b) => [b.u0, b.v1],
  ];
  for (const cornerFn of corners) {
    const pts = boxes.map((b, t) => {
      const [u, v] = cornerFn(b);
      return framePt(u, v, t);
    });
    const d = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`).join('');
    flowLines.push(`<path d="${d}" fill="none" stroke="${cyan}" stroke-opacity="0.52" stroke-width="1.15" stroke-dasharray="3 4"/>`);
  }

  // Render frames back -> front (t-3 behind -> t0 unobstructed in front!)
  const frameEls = [];
  for (let t = 0; t < boxes.length; t++) {
    const b = boxes[t];
    const isActive = t === boxes.length - 1; // frontmost t0 frame is hero
    const op = 0.22 + t * 0.21;
    const fillOp = isActive ? 0.94 : 0.80 + t * 0.04;

    // Frame panel
    const outer = quadPath(0, 0, 1, 1, t);

    // Subtle 4x3 ViT patch grid inside each video frame
    const grid = [];
    for (let c = 1; c < 4; c++) {
      const a = framePt(c / 4, 0, t);
      const z = framePt(c / 4, 1, t);
      grid.push(`<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(z[0])}" y2="${fmt(z[1])}" stroke="${ink}" stroke-opacity="${(isActive ? 0.16 : op * 0.22).toFixed(3)}" stroke-width="0.8"/>`);
    }
    for (let r = 1; r < 3; r++) {
      const a = framePt(0, r / 3, t);
      const z = framePt(1, r / 3, t);
      grid.push(`<line x1="${fmt(a[0])}" y1="${fmt(a[1])}" x2="${fmt(z[0])}" y2="${fmt(z[1])}" stroke="${ink}" stroke-opacity="${(isActive ? 0.16 : op * 0.22).toFixed(3)}" stroke-width="0.8"/>`);
    }

    // Tracked vermilion bounding box inside frame
    const bbox = quadPath(b.u0, b.v0, b.u1, b.v1, t);
    const centroid = framePt((b.u0 + b.u1) * 0.5, (b.v0 + b.v1) * 0.5, t);
    const stampPt = framePt(1.04, 0.14, t);

    // Precision crosshair reticle on active front frame
    const reticle = isActive
      ? `<circle cx="${fmt(centroid[0])}" cy="${fmt(centroid[1])}" r="8" fill="none" stroke="${accent}" stroke-opacity="0.45" stroke-width="1"/>
         <circle cx="${fmt(centroid[0])}" cy="${fmt(centroid[1])}" r="3.4" fill="${accent}"/>`
      : `<circle cx="${fmt(centroid[0])}" cy="${fmt(centroid[1])}" r="2.2" fill="${cyan}" fill-opacity="0.8"/>`;

    frameEls.push(`
      <g>
        <path d="${outer}" fill="${paper}" fill-opacity="${fillOp.toFixed(2)}" stroke="${ink}" stroke-opacity="${isActive ? 0.92 : op.toFixed(2)}" stroke-width="${isActive ? 1.7 : 1.1}"/>
        ${grid.join('')}
        <path d="${bbox}" fill="${accent}" fill-opacity="${isActive ? 0.11 : 0.05}" stroke="${accent}" stroke-opacity="${isActive ? 0.95 : (0.30 + t * 0.14).toFixed(2)}" stroke-width="${isActive ? 2.0 : 1.15}"/>
        ${reticle}
        <text x="${fmt(stampPt[0])}" y="${fmt(stampPt[1])}" fill="${isActive ? accent : muted}" font-family="IBM Plex Mono, monospace" font-size="11.5" font-weight="${isActive ? 600 : 400}">${b.label}</text>
      </g>
    `);
  }

  // Bold centroid temporal vector overlaid cleanly on top
  const centroidPts = boxes.map((b, t) => framePt((b.u0 + b.u1) * 0.5, (b.v0 + b.v1) * 0.5, t));
  const centroidPath = centroidPts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${fmt(x)} ${fmt(y)}`).join('');

  return `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg">
    <g>${dots.join('')}</g>
    <g>${flowLines.join('')}</g>
    <g>${frameEls.join('')}</g>
    <path d="${centroidPath}" fill="none" stroke="${accent}" stroke-opacity="0.72" stroke-width="1.5" stroke-dasharray="4 3"/>
    <g stroke="${ink}" stroke-opacity="0.18" stroke-width="1" fill="none">
      <path d="M14 28V14h14"/>
      <path d="M${W - 14} 28V14h-14"/>
      <path d="M14 ${H - 28}v14h14"/>
      <path d="M${W - 14} ${H - 28}v14h-14"/>
    </g>
    <text x="${W - 30}" y="32" text-anchor="end" fill="${muted}" font-family="IBM Plex Mono, monospace" font-size="10.5" letter-spacing="0.08em">TEMPORAL STACK // VIDEO AI</text>
    <text x="30" y="${H - 24}" fill="${muted}" font-family="IBM Plex Mono, monospace" font-size="10.5" letter-spacing="0.06em">44.4268° N, 26.1025° E</text>
  </svg>`;
}

function renderArtwork(artType, seedStr, theme) {
  switch (artType) {
    case 'genesis':
      return renderGenesisArt(seedStr);
    case 'orbital':
      return renderOrbitalArt(seedStr);
    case 'frames':
      return renderVideoFramesArt(seedStr);
    case 'wave':
    default:
      return renderWaveSurfaceArt(seedStr, theme);
  }
}

// ---------------------------------------------------------------------------
// Card HTML Builder
// ---------------------------------------------------------------------------
function buildCardHtml(card) {
  const isDark = card.theme === 'dark';
  const artSvg = renderArtwork(card.art, card.seed || card.id, card.theme);
  const titleFontSize = card.titleSize || (card.title.length > 34 ? 54 : card.title.length > 22 ? 62 : 76);

  const terminalBlock = card.terminal
    ? `<div class="terminal-box">
        <div class="terminal-meta">
          <span class="nas-led" aria-hidden="true"></span>
          <span>${escapeHtml(card.terminal.meta)}</span>
        </div>
        <div class="terminal-line">${escapeHtml(card.terminal.line)}</div>
      </div>`
    : '';

  const chipsBlock =
    card.chips && card.chips.length
      ? `<div class="chips">${card.chips.map((c) => `<span class="chip">${escapeHtml(c)}</span>`).join('')}</div>`
      : '';

  const titleHtml = Array.isArray(card.titleLines)
    ? card.titleLines.map(escapeHtml).join('<br>')
    : escapeHtml(card.title);

  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="${FONTS_CSS}">
<style>
  * { box-sizing: border-box; margin: 0; padding: 0; }
  html, body {
    width: ${WIDTH}px;
    height: ${HEIGHT}px;
    overflow: hidden;
    -webkit-font-smoothing: antialiased;
    text-rendering: geometricPrecision;
  }

  body {
    position: relative;
    background: ${isDark ? '#14161e' : '#faf8f5'};
    color: ${isDark ? '#f0ece4' : '#272935'};
    font-family: "Newsreader", Georgia, serif;
  }

  /* Subtle ambient depth backdrop (uniform archival paper on light cards so hidden-line fills blend invisibly) */
  .backdrop {
    position: absolute;
    inset: 0;
    pointer-events: none;
    background: ${
      isDark
        ? 'radial-gradient(460px 400px at 76% 48%, rgba(242, 124, 110, 0.09), transparent 72%), radial-gradient(380px 320px at 84% 72%, rgba(64, 186, 234, 0.06), transparent 70%), #151720'
        : '#faf8f5'
    };
  }

  /* Exact 6px top accent bar mirroring eek.ro header */
  .top-bar {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 6px;
    background: ${isDark ? '#da4939' : '#272935'};
  }

  .canvas {
    position: relative;
    z-index: 2;
    width: 100%;
    height: 100%;
    padding: 48px 64px 36px 72px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
  }

  .main-grid {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 28px;
    flex: 1;
    min-height: 0;
  }

  .copy-col {
    width: ${card.copyWidth || 595}px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    padding-bottom: 6px;
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 14px;
    margin-bottom: 24px;
  }

  .eyebrow-text {
    font-family: "IBM Plex Mono", ui-monospace, monospace;
    font-size: 14px;
    font-weight: 500;
    letter-spacing: 0.13em;
    text-transform: uppercase;
    color: ${isDark ? '#f27c6e' : '#575b66'};
  }

  .eyebrow-accent {
    color: ${isDark ? '#f27c6e' : '#b83224'};
  }

  h1 {
    font-family: "Newsreader", Georgia, serif;
    font-optical-sizing: auto;
    font-variation-settings: "opsz" 72;
    font-size: ${titleFontSize}px;
    font-weight: 500;
    line-height: 1.04;
    letter-spacing: -0.028em;
    color: ${isDark ? '#f0ece4' : '#272935'};
    margin-bottom: 20px;
  }

  .subtitle {
    font-family: "Newsreader", Georgia, serif;
    font-style: italic;
    font-size: ${card.subtitleSize || 26}px;
    font-weight: 400;
    line-height: 1.38;
    color: ${isDark ? '#c4bfb5' : '#4e5361'};
    max-width: ${card.subtitleMaxWidth || 555}px;
    text-wrap: balance;
  }

  .terminal-box {
    margin-top: 28px;
    align-self: flex-start;
    display: inline-flex;
    flex-direction: column;
    gap: 7px;
    padding: 13px 22px;
    border-radius: 6px;
    background: rgba(11, 13, 19, 0.78);
    border: 1px solid rgba(240, 236, 228, 0.12);
  }

  .terminal-meta {
    display: flex;
    align-items: center;
    gap: 10px;
    font-family: "IBM Plex Mono", ui-monospace, monospace;
    font-size: 12.5px;
    letter-spacing: 0.05em;
    color: #9499ad;
  }

  .nas-led {
    display: inline-block;
    width: 10px;
    height: 3.5px;
    border-radius: 1.5px;
    background: #f5b041;
    box-shadow: 0 0 8px rgba(245, 176, 65, 0.85);
  }

  .terminal-line {
    font-family: "IBM Plex Mono", ui-monospace, monospace;
    font-size: 14.5px;
    font-weight: 500;
    color: #6ee7a0;
    letter-spacing: 0.02em;
  }

  .chips {
    margin-top: 28px;
    display: flex;
    flex-wrap: wrap;
    gap: 10px;
  }

  .chip {
    font-family: "IBM Plex Mono", ui-monospace, monospace;
    font-size: 12px;
    font-weight: 500;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    padding: 6px 12px;
    border-radius: 3px;
    color: ${isDark ? '#d8d3c9' : '#4e5361'};
    background: ${isDark ? 'rgba(240, 236, 228, 0.05)' : 'rgba(39, 41, 53, 0.045)'};
    border: 1px solid ${isDark ? 'rgba(240, 236, 228, 0.14)' : 'rgba(39, 41, 53, 0.15)'};
  }

  .art-col {
    flex: 1;
    display: flex;
    align-items: center;
    justify-content: flex-end;
    margin-right: -12px;
  }

  .art-col svg {
    display: block;
    max-height: 486px;
    width: auto;
  }

  .colophon {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding-top: 18px;
    border-top: 1px solid ${isDark ? 'rgba(240, 236, 228, 0.13)' : '#dfd9cf'};
    font-family: "IBM Plex Mono", ui-monospace, monospace;
    font-size: 15px;
  }

  .colophon-left {
    color: ${isDark ? '#989eb3' : '#575b66'};
    letter-spacing: 0.01em;
  }

  .colophon-right {
    color: ${isDark ? '#f27c6e' : '#b83224'};
    font-weight: 500;
    letter-spacing: 0.02em;
  }
</style>
</head>
<body>
  <div class="backdrop"></div>
  <div class="top-bar"></div>
  <div class="canvas">
    <div class="main-grid">
      <div class="copy-col">
        <div class="eyebrow">
          ${robotBadgeSvg(card.theme, 42)}
          <span class="eyebrow-text">${escapeHtml(card.eyebrow)}</span>
        </div>
        <h1>${titleHtml}</h1>
        <p class="subtitle">${escapeHtml(card.subtitle)}</p>
        ${terminalBlock}
        ${chipsBlock}
      </div>
      <div class="art-col">
        ${artSvg}
      </div>
    </div>
    <footer class="colophon">
      <span class="colophon-left">${escapeHtml(card.footerLeft)}</span>
      <span class="colophon-right">${escapeHtml(card.footerRight)}</span>
    </footer>
  </div>
</body>
</html>`;
}

// ---------------------------------------------------------------------------
// Built-in Site OG Cards
// ---------------------------------------------------------------------------
const BUILTIN_CARDS = [
  {
    id: 'default',
    out: path.join(IMG_DIR, 'og-default.png'),
    theme: 'light',
    art: 'wave',
    seed: 'eek-ro-default',
    eyebrow: 'EEK.RO  ·  PERSONAL LAB',
    title: "Eek's Lab",
    titleSize: 86,
    subtitle: 'Training runs, ideas, wild experiments and occasional sci-fi.',
    subtitleMaxWidth: 505,
    chips: ['TRAINING RUNS', 'EXPERIMENTS', 'SCI-FI'],
    footerLeft: 'Radu-Sebastian Amarie (Eek)',
    footerRight: 'https://eek.ro',
  },
  {
    id: '1-5b-part-1',
    out: path.join(IMG_DIR, 'og-1-5b-part-1.png'),
    theme: 'dark',
    art: 'genesis',
    seed: '1-5b-part-1',
    copyWidth: 575,
    eyebrow: 'SCI-FI  ·  SERIES 1.5B  ·  ~15 MIN READ',
    title: '1.5B: Part 1',
    titleSize: 88,
    subtitle: 'March 2027. Eight months of dead experiments, a 72-hour run, and one blinking amber light.',
    subtitleSize: 25,
    terminal: {
      meta: 'nas01 · 1.5B · 72h 42m',
      line: '> Finished successfully.',
    },
    footerLeft: 'Radu-Sebastian Amarie (Eek)',
    footerRight: 'eek.ro/1-5b-part-1',
  },
  {
    id: 'sci-fi',
    out: path.join(IMG_DIR, 'og-sci-fi.png'),
    theme: 'dark',
    art: 'orbital',
    seed: 'eek-sci-fi',
    copyWidth: 585,
    eyebrow: 'EEK.RO  ·  FICTION ARCHIVE',
    title: 'Sci-Fi',
    titleSize: 88,
    subtitle: 'Occasional short sci-fi stories and serials on intelligence, machines, and unintended consequences.',
    subtitleSize: 26,
    chips: ['1.5B SERIAL', 'SHORT STORIES'],
    footerLeft: 'Radu-Sebastian Amarie (Eek)',
    footerRight: 'eek.ro/sci-fi',
  },
  {
    id: 'about',
    out: path.join(IMG_DIR, 'og-about.png'),
    theme: 'light',
    art: 'frames',
    seed: 'eek-about',
    copyWidth: 590,
    eyebrow: 'ABOUT  ·  BUCHAREST, RO',
    titleLines: ['Radu-Sebastian', 'Amarie (Eek)'],
    titleSize: 64,
    subtitle: 'Software & AI engineer. Co-Founder & CTO at It Just Works (StarZero), building video understanding models & civic tools.',
    subtitleSize: 23.5,
    subtitleMaxWidth: 540,
    chips: ['STARZERO', 'DESTRAJĂ.RO', 'HUGGING FACE'],
    footerLeft: 'Bucharest · It Just Works (StarZero)',
    footerRight: 'eek.ro/about',
  },
];

// ---------------------------------------------------------------------------
// Minimal Jekyll Frontmatter Parser for --post <file>
// ---------------------------------------------------------------------------
function parsePostFile(postPath) {
  const raw = fs.readFileSync(postPath, 'utf8');
  const match = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!match) {
    throw new Error(`No YAML frontmatter found in ${postPath}`);
  }
  const fmRaw = match[1];
  const body = match[2];

  const fm = {};
  let currentArrayKey = null;
  for (const line of fmRaw.split(/\r?\n/)) {
    const arrMatch = line.match(/^\s*-\s+(.+)$/);
    if (arrMatch && currentArrayKey) {
      fm[currentArrayKey].push(arrMatch[1].trim().replace(/^["']|["']$/g, ''));
      continue;
    }
    const kv = line.match(/^([a-zA-Z0-9_-]+):\s*(.*)$/);
    if (kv) {
      const key = kv[1];
      const val = kv[2].trim();
      if (val === '') {
        fm[key] = [];
        currentArrayKey = key;
      } else {
        currentArrayKey = null;
        fm[key] = val.replace(/^["']|["']$/g, '');
      }
    }
  }

  const words = body.replace(/```[\s\S]*?```/g, ' ').replace(/[^\w\s]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil(words / 240));
  const filename = path.basename(postPath, path.extname(postPath));
  const slug = fm.slug || filename.replace(/^\d{4}-\d{2}-\d{2}-/, '');

  const categories = Array.isArray(fm.categories) ? fm.categories : fm.categories ? [fm.categories] : [];
  const tags = Array.isArray(fm.tags) ? fm.tags : fm.tags ? [fm.tags] : [];
  const isSciFi = categories.includes('sci-fi');

  return {
    fm,
    slug,
    mins,
    categories,
    tags,
    isSciFi,
  };
}

// ---------------------------------------------------------------------------
// Headless Chrome Finder & Renderer
// ---------------------------------------------------------------------------
function findChrome() {
  const candidates = [
    process.env.CHROME_PATH,
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/Applications/Chromium.app/Contents/MacOS/Chromium',
    '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
    '/usr/bin/chromium-browser',
  ].filter(Boolean);

  for (const bin of candidates) {
    if (fs.existsSync(bin)) return bin;
  }
  throw new Error('Could not find Chrome/Chromium binary. Set CHROME_PATH env var.');
}

function renderCardToPng(chromeBin, card, tmpDir) {
  const html = buildCardHtml(card);
  const htmlPath = path.join(tmpDir, `${card.id}.html`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  fs.mkdirSync(path.dirname(card.out), { recursive: true });

  execFileSync(
    chromeBin,
    [
      '--headless=new',
      '--disable-gpu',
      '--hide-scrollbars',
      '--no-sandbox',
      `--window-size=${WIDTH},${HEIGHT}`,
      '--force-device-scale-factor=1',
      '--virtual-time-budget=4500',
      `--screenshot=${card.out}`,
      `file://${htmlPath}`,
    ],
    { stdio: 'pipe' }
  );

  const stat = fs.statSync(card.out);
  const rel = path.relative(REPO_ROOT, card.out);
  console.log(`  rendered ${rel} (${(stat.size / 1024).toFixed(1)} KB)`);
}

// ---------------------------------------------------------------------------
// CLI Entrypoint
// ---------------------------------------------------------------------------
function parseArgs(argv) {
  const opts = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--only' && argv[i + 1]) opts.only = argv[++i];
    else if (arg === '--post' && argv[i + 1]) opts.post = argv[++i];
    else if (arg === '--art' && argv[i + 1]) opts.art = argv[++i];
    else if (arg === '--theme' && argv[i + 1]) opts.theme = argv[++i];
    else if (arg === '--out' && argv[i + 1]) opts.out = argv[++i];
    else if (arg === '--help' || arg === '-h') opts.help = true;
  }
  return opts;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.help) {
    console.log(`Usage:
  node scripts/gen-og.mjs                            Regenerate all built-in OG cards
  node scripts/gen-og.mjs --only <id>                Regenerate one built-in card (${BUILTIN_CARDS.map((c) => c.id).join(', ')})
  node scripts/gen-og.mjs --post <path> [options]    Generate OG card for any Jekyll post
    --art   genesis | orbital | wave | frames
    --theme dark | light
    --out   output PNG path`);
    return;
  }

  const chromeBin = findChrome();
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'eek-og-'));

  try {
    if (opts.post) {
      const postPath = path.resolve(REPO_ROOT, opts.post);
      const parsed = parsePostFile(postPath);
      const theme = opts.theme || (parsed.isSciFi ? 'dark' : 'light');
      const art = opts.art || (parsed.isSciFi ? 'genesis' : 'wave');
      const out = opts.out
        ? path.resolve(REPO_ROOT, opts.out)
        : parsed.fm.ogimage
        ? path.join(REPO_ROOT, parsed.fm.ogimage.replace(/^\//, ''))
        : path.join(IMG_DIR, `og-${parsed.slug}.png`);

      const catLabel = parsed.categories.length ? parsed.categories[0].toUpperCase() : 'NOTES';
      const seriesLabel = parsed.fm.series ? `  ·  SERIES ${parsed.fm.series}` : '';
      const eyebrow = `${catLabel}${seriesLabel}  ·  ~${parsed.mins} MIN READ`;
      const chips = [...parsed.categories, ...parsed.tags].slice(0, 3).map((t) => t.toUpperCase());

      const card = {
        id: parsed.slug,
        out,
        theme,
        art,
        seed: parsed.slug,
        eyebrow,
        title: parsed.fm.title || parsed.slug,
        subtitle: parsed.fm.description || parsed.fm.subtitle || '',
        chips,
        footerLeft: 'Radu-Sebastian Amarie (Eek)',
        footerRight: `eek.ro/${parsed.slug}`,
      };
      console.log(`Generating OG card for ${path.relative(REPO_ROOT, postPath)}...`);
      renderCardToPng(chromeBin, card, tmpDir);
      return;
    }

    const targets = opts.only
      ? BUILTIN_CARDS.filter((c) => c.id === opts.only)
      : BUILTIN_CARDS;

    if (!targets.length) {
      throw new Error(`Unknown card "${opts.only}". Available: ${BUILTIN_CARDS.map((c) => c.id).join(', ')}`);
    }

    console.log(`Generating ${targets.length} OG card(s) with Chrome...`);
    for (const card of targets) {
      renderCardToPng(chromeBin, card, tmpDir);
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

main();
