// "Make the Behr": a clicking game that walks the visitor through the making
// of a (concept) hero necklace, while a counter in the corner adds up the
// hands-on atelier hours each step takes. Built with framer-motion.
//
// Three builds, one per tier of the luxury pyramid (see BUILDS).
//
// Class project prototype (MKTG-UB Luxury Marketing). Hours are illustrative
// estimates, not Jennifer Behr's real production data.
import { useEffect, useMemo, useRef, useState } from "react";
import HelperLayer, { type Helper, type Kind, type Prop } from "./BehrHelpers";
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
} from "framer-motion";

type Step = {
  id: string;
  title: string;
  verb: string; // button label
  hours: number;
  clicks: number;
  copy: string;
  tags: string[]; // course frameworks this step demonstrates
  helper: Kind; // which animal helps
  prop?: "pencil" | "wax" | "flame" | "ring" | "sparkle"; // what it carries (builds made from layered photos)
};

type Pt = { x: number; y: number; r: number };
type Stop = { x: number; y: number; img?: string }; // img: carry this photo instead of the step's prop

type Pillar = { col: string; v: "yes" | "watch"; why: string };

// One build per tier of the pyramid. Everything a build says or shows comes from here.
type Build = {
  id: "suite" | "cap" | "clip";
  tab: string;
  tier: string; // the brief's tier name
  consumer: string; // the matching consumer
  role: string; // what the tier does for the house
  name: string;
  desc: string;
  kicker: string;
  headline: string;
  intro: string;
  edition: [string, string];
  stamp: string; // written on the tile when the piece is finished
  specs: [string, string][];
  done: string;
  next: string;
  price: string;
  lv: Pillar[];
  // Builds without their own drawing code are three aligned photos: pencil, in progress, finished.
  // The finished photo is revealed piece by piece, where the helpers actually work:
  // the bow when it is cast or joined, each crystal as it is set, the rest at the final polish.
  layers?: {
    sketch: string;
    mid: string;
    final: string;
    midSteps: number[]; // steps that bring in the in-progress photo
    bow: { cx: number; cy: number; rx: number; ry: number; step: number; bench?: { step: number; x: number; y: number; w: number } };
    stones: Pt[]; // every crystal on the photo, in the order they are set
    setStep: number;
    restStep: number; // the final polish
    ring?: { step: number; x: number; y: number; r: number }; // a place to point at when nothing visibly changes
    stops: (Stop[] | "stones" | "bench")[]; // where the helper lands on each click, per step
  };
  steps: Step[];
};

// Positions on the layered photos, in the game's 600 x 560 box (the 840 px photo sits at 90,70 at half size).
// The cap's crystals were found by comparing the finished photo with the net-only one; the rest were measured
// on a grid over the photos. Crystals are listed in the order they are set: from the brow up to the crown.
const CAP_STONES: Pt[] = [{"x":190.9,"y":321.1,"r":7},{"x":185.7,"y":309.5,"r":6.5},{"x":407.9,"y":306.9,"r":7.5},{"x":182,"y":295.2,"r":8.5},{"x":414.7,"y":296.8,"r":5},{"x":407.2,"y":293.5,"r":8.5},{"x":182.4,"y":280.2,"r":9.5},{"x":402.6,"y":278.2,"r":10},{"x":415.7,"y":279.3,"r":6},{"x":419.3,"y":281.8,"r":8.5},{"x":186.7,"y":264.4,"r":9.5},{"x":425,"y":268.8,"r":8},{"x":173.5,"y":248.8,"r":7},{"x":195.5,"y":250.2,"r":10},{"x":210.2,"y":238,"r":10},{"x":229.3,"y":229,"r":10.5},{"x":251.6,"y":223.3,"r":11},{"x":325.2,"y":222.3,"r":11},{"x":346.8,"y":227.3,"r":10.5},{"x":181.1,"y":221.7,"r":7},{"x":214.9,"y":210.1,"r":8},{"x":275.7,"y":220.4,"r":11},{"x":301.2,"y":220,"r":12},{"x":172,"y":206.8,"r":6},{"x":270.9,"y":202.6,"r":9.5},{"x":332.2,"y":204.4,"r":9.5},{"x":195.6,"y":192.3,"r":7.5},{"x":184.3,"y":177.7,"r":6.5},{"x":240.7,"y":181.3,"r":8},{"x":301.9,"y":177,"r":9},{"x":367.6,"y":176.1,"r":8.5},{"x":178.7,"y":167.8,"r":5},{"x":216.7,"y":163.8,"r":7.5},{"x":383,"y":163.8,"r":7},{"x":418.9,"y":167.5,"r":5.5},{"x":271,"y":155.5,"r":8},{"x":332.2,"y":155.7,"r":8},{"x":397,"y":150.3,"r":6},{"x":194.8,"y":140.7,"r":5.5},{"x":201.6,"y":150,"r":6},{"x":244.1,"y":138.3,"r":7.5},{"x":357,"y":138.8,"r":7},{"x":403.7,"y":140.2,"r":5},{"x":301.7,"y":133.9,"r":8},{"x":373.7,"y":126.1,"r":6.5},{"x":215.7,"y":117.3,"r":5.5},{"x":224.9,"y":125.9,"r":6},{"x":273.6,"y":117.7,"r":7.5},{"x":327.8,"y":117.7,"r":7},{"x":383.3,"y":117.4,"r":6},{"x":252,"y":105.7,"r":6.5},{"x":346.8,"y":106.1,"r":7},{"x":240.9,"y":98.1,"r":6},{"x":276.9,"y":91.5,"r":6.5},{"x":300.5,"y":102,"r":7.5},{"x":322.1,"y":91.7,"r":6.5},{"x":358.2,"y":98.6,"r":5.5},{"x":263.5,"y":87.9,"r":5.5},{"x":334.8,"y":88.1,"r":6}];
const CAP_BOW = { cx: 394, cy: 218, rx: 43, ry: 52 };
const CAP_BENCH = { x: 108, y: 392, w: 62 }; // where the cast bow waits before it is joined
// Set from the bow outwards, one each side per click.
const CLIP_STONES: Pt[] = [
  { x: 241, y: 262.5, r: 8.5 },
  { x: 366.5, y: 244.5, r: 8.5 },
  { x: 219.5, y: 270, r: 8 },
  { x: 389.5, y: 247.5, r: 8 },
  { x: 201, y: 280, r: 7.5 },
  { x: 409.5, y: 251.5, r: 7.5 },
  { x: 184, y: 289, r: 7 },
  { x: 426.5, y: 256.5, r: 7 },
  { x: 170, y: 300, r: 6.5 },
  { x: 440, y: 262.5, r: 6.5 },
];
const CLIP_BOW = { cx: 303, cy: 254, rx: 57, ry: 53 };
// Points on the cast bow, as fractions of its box (from the bow photo used by the necklace).
const BOW_REL = { knot: [0.495, 0.331], loopL: [0.203, 0.27], tail: [0.655, 0.713] };
const BOW_RATIO = 175.7 / 150;

const LV_COLS = ["Increase revenues", "Increase margins", "Excellence in execution", "Quality", "Image and heritage", "Customer experience"];
const lv = (rows: [Pillar["v"], string][]): Pillar[] => rows.map(([v, why], i) => ({ col: LV_COLS[i], v, why }));

const BUILDS: Build[] = [
  {
    id: "suite",
    tab: "The Behr Suite",
    tier: "Inaccessible luxury",
    consumer: "Absolute consumer",
    role: "The dream. It survives the trends and pulls everyone else in.",
    name: "The Behr",
    desc: "Our new hero suite: a crystal collar with a sculpted bow, and the earrings and brooch cast from the same carving. Carved, cast, set and signed by hand in our Brooklyn studio, and made to order. Make it yourself, one step at a time, and watch the hours add up. Nothing here is for sale.",
    kicker: "The Behr Suite · Nº 01 to 50",
    headline: "Make the Behr.",
    intro: "Eight steps, from a pencil drawing to an engraved edition number. Every click is time our atelier spends on a single suite.",
    edition: ["Edition", "50 suites, made to order"],
    stamp: "Nº 01 of 50",
    specs: [
      ["Made in", "Brooklyn, New York"],
      ["The suite", "Necklace, earrings, brooch"],
      ["Price", "On request"],
    ],
    done: "In our studio it takes 77 hours of skilled hands: 20 stones set one by one, a bow carved in wax and cast in brass, a clasp we engineered ourselves. The earrings and the brooch are cast from the same carving. Fifty will be made, each one to order.",
    next: "The Behr will be shown first where it is made. Fifty guests are invited to our Brooklyn studio to see the wax models, the tools and the hands behind it, one guest for each suite in the edition.",
    price: "Made to order with a deposit, price on request. At 77 hours at the bench it sits above anything in the current collection, where the top necklace is $1,698 and the top headpiece is $3,125 (jenniferbehr.com, December 2026). Its job is the dream, not volume.",
    lv: lv([
      ["watch", "Small on its own: fifty suites. It earns through the halo it gives the two tiers below."],
      ["yes", "Made to order with a deposit, so there is no unsold stock and the price follows the hours."],
      ["watch", "Fifty suites at 77 hours is about 3,850 bench hours. Delivered across the year and never rushed."],
      ["yes", "Every step stays in the Brooklyn studio. Nothing is outsourced."],
      ["yes", "A sculptor's bow, in the jewelry the house has made since 2017."],
      ["yes", "The client follows the piece at the bench and receives a numbered, signed suite."],
    ]),
    steps: [
      {
        id: "sketch",
        title: "Draw it",
        verb: "Draw a line",
        hours: 6,
        clicks: 4,
        copy: "Jennifer trained as a sculptor and an art historian. Every piece starts as a pencil drawing at the studio table.",
        tags: ["ASCEND · Art", "IP & design"],
        helper: "bear",
      },
      {
        id: "wax",
        title: "Carve the wax",
        verb: "Carve",
        hours: 14,
        clicks: 5,
        copy: "The bow is carved by hand in jeweler's wax, at full size, until it holds its shape from every angle.",
        tags: ["ASCEND · Design", "Skilled labor"],
        helper: "beaver",
      },
      {
        id: "source",
        title: "Gather the materials",
        verb: "Choose a material",
        hours: 8,
        clicks: 4,
        copy: "Gold chain from a New York maker, vintage crystal from twenty years of archive, brilliants sorted by hand. We make only what we need.",
        tags: ["ASCEND · Science", "Rare raw materials", "Controlled supply chain"],
        helper: "magpie",
      },
      {
        id: "cast",
        title: "Cast in brass",
        verb: "Pour",
        hours: 10,
        clicks: 4,
        copy: "The wax burns away and molten brass takes its place, once for the collar, then for the earrings and the brooch. The product is the result of the process.",
        tags: ["Specialized tools", "Proprietary process"],
        helper: "salamander",
      },
      {
        id: "set",
        title: "Set every stone",
        verb: "Set stones",
        hours: 22,
        clicks: 7,
        copy: "Each crystal is placed and its prongs pressed closed by hand, one at a time. This is the step no machine does well.",
        tags: ["Skilled labor", "Tacit knowledge"],
        helper: "mouse",
      },
      {
        id: "clasp",
        title: "Engineer the clasp",
        verb: "Fit the magnet",
        hours: 5,
        clicks: 3,
        copy: "A clasp finished by hand with a magnet inside, adapted from the one we engineered for our hair pieces. It closes with one hand.",
        tags: ["ASCEND · Engineering", "Proprietary process"],
        helper: "lobster",
      },
      {
        id: "assemble",
        title: "Assemble",
        verb: "Join",
        hours: 9,
        clicks: 3,
        copy: "The bow is joined to the collar in the Brooklyn studio, where every Jennifer Behr piece is still made.",
        tags: ["Factory at original location"],
        helper: "squirrel",
      },
      {
        id: "sign",
        title: "Polish and sign",
        verb: "Polish",
        hours: 3,
        clicks: 3,
        copy: "A final polish and inspection, then the edition number is engraved by hand. Fifty will be made. Never more.",
        tags: ["Limited collection", "Limited inventory"],
        helper: "owl",
      },
    ],
  },
  {
    id: "cap",
    tab: "The Behr Juliet Cap",
    tier: "Intermediary luxury",
    consumer: "Aspirational consumer",
    role: "Belongs to the luxurious world. This is where the house grows.",
    name: "The Behr Juliet Cap",
    desc: "A Juliet cap made as jewelry: a net of gold chain with a crystal at every crossing and the Behr bow at the temple, built, set and signed by hand in our Brooklyn studio. Make it yourself, one step at a time. Nothing here is for sale.",
    kicker: "Behr Juliet Cap · Bridal",
    headline: "Make the cap.",
    intro: "Six steps, from a pencil drawing to the last polish. Every click is time our atelier spends on a single cap.",
    edition: ["Made", "To order"],
    stamp: "Signed inside",
    specs: [
      ["Made in", "Brooklyn, New York"],
      ["The bow", "Cast from the Behr carving"],
      ["Price", "$1,295"],
    ],
    done: "In our studio it takes about twelve hours of skilled hands: a net linked one crossing at a time, about sixty crystals set by hand, and a bow cast from the same carving as Nº 01 to 50. It is made to order and never marked down.",
    next: "Every bride is fitted in person. Request a private fitting at our Brooklyn studio and have the cap shaped to your head.",
    price: "$1,295 is our assumption. It sits between the Lace Juliet Cap at $995 and the Prevost Headpiece at $2,195 on jenniferbehr.com (December 2026). About twelve hours at the bench sit behind it. This is the tier a client comes back to: the bride who wore the cap returns for the earrings.",
    lv: lv([
      ["yes", "A new bridal piece in a price band where the house already sells. Fittings bring brides into the rest of the collection."],
      ["yes", "About twelve bench hours against $1,295, made to order, with no markdowns."],
      ["watch", "Setting about sixty crystals is slow work. It is made to order so it never queues ahead of the suite."],
      ["yes", "The net, the bow and the setting are all done in the studio. Nothing is outsourced."],
      ["yes", "The Juliet cap is the house's own bridal territory, now carrying the bow."],
      ["yes", "A private fitting takes the place of a checkout page."],
    ]),
    layers: {
      sketch: "cap-sketch.webp",
      mid: "cap-base.webp",
      final: "cap.webp",
      midSteps: [1],
      bow: { ...CAP_BOW, step: 4, bench: { step: 2, ...CAP_BENCH } },
      stones: CAP_STONES,
      setStep: 3,
      restStep: 5,
      stops: [
        // draw: the crown, the brow, where the bow will sit
        [{ x: 301.7, y: 133.9 }, { x: 301.2, y: 220 }, { x: 401, y: 198.5 }],
        // build the net: four crossings of the lattice, from the brow up
        [{ x: 240.7, y: 181.3 }, { x: 332.2, y: 155.7 }, { x: 273.6, y: 117.7 }, { x: 300.5, y: 102 }],
        "bench", // cast the bow: on the bow itself, at the bench
        "stones", // set the crystals: on the crystal being set
        // join the bow: the squirrel carries it to the temple, then fixes it
        [{ x: 401, y: 198.5, img: "bow.webp" }, { x: 373.5, y: 186.5 }, { x: 403.5, y: 240 }],
        // polish: a brow crystal, the bow, the crown
        [{ x: 275.7, y: 220.4 }, { x: 418.5, y: 185 }, { x: 301.9, y: 177 }],
      ],
    },
    steps: [
      {
        id: "cap-draw",
        title: "Draw it",
        verb: "Draw a line",
        hours: 0.5,
        clicks: 3,
        copy: "A Juliet cap from the 1920s, redrawn as jewelry: a net of gold chain, a crystal at every crossing, and the bow from the Behr necklace at the temple.",
        tags: ["ASCEND · Art", "IP & design"],
        helper: "bear",
        prop: "pencil",
      },
      {
        id: "cap-net",
        title: "Build the net",
        verb: "Link",
        hours: 3,
        clicks: 4,
        copy: "Fine gold chain is linked into a lattice over a wooden block, one crossing at a time, until it sits close to the head and moves with it.",
        tags: ["Specialized tools", "ASCEND · Engineering"],
        helper: "beaver",
        prop: "ring",
      },
      {
        id: "cap-cast",
        title: "Cast the bow",
        verb: "Pour",
        hours: 1,
        clicks: 3,
        copy: "The bow is cast in brass from the same wax carving as the necklace, then plated in gold. The product is the result of the process.",
        tags: ["Proprietary process", "IP & design"],
        helper: "salamander",
        prop: "flame",
      },
      {
        id: "cap-set",
        title: "Set the crystals",
        verb: "Set a stone",
        hours: 6,
        clicks: 6,
        copy: "About sixty crystals, one at every crossing and a full row along the brow, each pressed into its bezel by hand.",
        tags: ["Skilled labor", "Tacit knowledge"],
        helper: "mouse",
      },
      {
        id: "cap-join",
        title: "Join the bow",
        verb: "Join",
        hours: 1,
        clicks: 3,
        copy: "The bow is joined at the temple and two combs are fitted inside, so the cap holds through a whole wedding day.",
        tags: ["ASCEND · Design", "Factory at original location"],
        helper: "squirrel",
        prop: "ring",
      },
      {
        id: "cap-sign",
        title: "Polish and sign",
        verb: "Polish",
        hours: 0.5,
        clicks: 3,
        copy: "A final polish and inspection, then our signature inside the band. Made to order and never marked down.",
        tags: ["Limited inventory", "Skilled labor"],
        helper: "owl",
        prop: "sparkle",
      },
    ],
  },
  {
    id: "clip",
    tab: "The Behr Clip",
    tier: "Accessible luxury",
    consumer: "Accessible consumer",
    role: "The way in. It has to differentiate from premium products, and it funds the top.",
    name: "The Behr Clip",
    desc: "An everyday claw clip in tortoise acetate, carrying the same bow as the hero necklace, cast in brass and set by hand in our Brooklyn studio. Make it yourself, one step at a time. Nothing here is for sale.",
    kicker: "The Behr Clip · Everyday",
    headline: "Make the clip.",
    intro: "Six steps and about two and a half hours at the bench. Every click is time our atelier spends on a single clip.",
    edition: ["Made", "In small batches"],
    stamp: "Signed",
    specs: [
      ["Made in", "Brooklyn, New York"],
      ["The bow", "Cast from the Behr carving"],
      ["Price", "$198"],
    ],
    done: "In our studio it takes about two and a half hours of skilled hands. The bow is cast from the same carving as Nº 01 to 50, and every crystal is set by hand. That is the difference from a clip that only looks like it.",
    next: "The clip is the first piece most clients own. Ask to see it made at the bench when you visit our Brooklyn studio.",
    price: "$198 is our assumption, in line with the Amira Jaw Clip in gold on jenniferbehr.com, where jaw clips run from $128 to $325. About two and a half bench hours keep the margin that pays for the talent and the prototypes at the top. Never discounted.",
    lv: lv([
      ["yes", "The entry price brings new clients in, as the brief asks."],
      ["yes", "About two and a half bench hours against $198. This tier funds the top."],
      ["watch", "Volume must never take bench time from the cap or the suite, so batches are capped."],
      ["yes", "A cast bow and crystals set by hand, in the studio. Nothing is outsourced."],
      ["watch", "Clips are the most copied category. It holds only because the bow and the signature are ours."],
      ["yes", "Signed inside the jaw, boxed like the jewelry, and sold with the story of the bow."],
    ]),
    layers: {
      sketch: "clip-sketch.webp",
      mid: "clip-raw.webp",
      final: "clip.webp",
      midSteps: [1],
      bow: { ...CLIP_BOW, step: 2 },
      stones: CLIP_STONES,
      setStep: 3,
      restStep: 5,
      ring: { step: 4, x: 276.5, y: 205, r: 30 },
      stops: [
        // draw: the bow, the top of the clip, the lower jaw
        [{ x: 309, y: 241 }, { x: 276.5, y: 160 }, { x: 190, y: 316.5 }],
        // shape the acetate: the top, then each end of the jaw
        [{ x: 276.5, y: 160 }, { x: 140, y: 336.5 }, { x: 460, y: 306.5 }],
        // cast the bow: the knot, a loop, the tail
        [{ x: 309, y: 241 }, { x: 270, y: 230 }, { x: 320, y: 286.5 }],
        "stones", // set the crystals: on the crystal being set
        // fit the spring: both ends of the hinge, then the coil
        [{ x: 250, y: 211.5 }, { x: 306.5, y: 200 }, { x: 276.5, y: 205 }],
        // polish: the bow, the last crystal, the top of the clip
        [{ x: 336.5, y: 223.5 }, { x: 440, y: 262.5 }, { x: 276.5, y: 160 }],
      ],
    },
    steps: [
      {
        id: "clip-draw",
        title: "Draw it",
        verb: "Draw a line",
        hours: 0.25,
        clicks: 3,
        copy: "The bow from the Behr necklace is redrawn at the scale of a clip, so the smallest piece we make carries the same line as the largest.",
        tags: ["ASCEND · Art", "IP & design"],
        helper: "bear",
        prop: "pencil",
      },
      {
        id: "clip-shape",
        title: "Shape the acetate",
        verb: "Shape",
        hours: 0.5,
        clicks: 3,
        copy: "Tortoise cellulose acetate is cut, warmed and curved into two jaws that meet tooth for tooth.",
        tags: ["ASCEND · Science", "Controlled supply chain"],
        helper: "beaver",
      },
      {
        id: "clip-cast",
        title: "Cast the bow",
        verb: "Pour",
        hours: 0.5,
        clicks: 3,
        copy: "The bow is cast in brass from the same wax carving as the necklace, then plated in gold. The product is the result of the process.",
        tags: ["Proprietary process", "Differentiate from premium"],
        helper: "salamander",
        prop: "flame",
      },
      {
        id: "clip-set",
        title: "Set the crystals",
        verb: "Set a stone",
        hours: 0.75,
        clicks: 5,
        copy: "Ten Austrian crystals are set by hand, one at a time. This is the step a copy skips.",
        tags: ["Skilled labor", "Tacit knowledge"],
        helper: "mouse",
      },
      {
        id: "clip-spring",
        title: "Fit the spring",
        verb: "Fit",
        hours: 0.25,
        clicks: 3,
        copy: "The spring is fitted and tested until the clip opens with one hand and holds through a whole day.",
        tags: ["ASCEND · Engineering", "Specialized tools"],
        helper: "lobster",
      },
      {
        id: "clip-sign",
        title: "Polish and sign",
        verb: "Polish",
        hours: 0.25,
        clicks: 3,
        copy: "A final polish, an inspection, and our signature inside the jaw. Made in small batches and never marked down.",
        tags: ["Factory at original location", "Limited inventory"],
        helper: "owl",
        prop: "sparkle",
      },
    ],
  },
];

// ---------- the piece, assembled from photographs ----------
// Everything sits in a 600 x 560 box. Positions were measured from the cut-out photos
// (see public/behr/CREDITS.md for sources).
const CHAIN = { x: 176.3, y: 18, w: 247.4, h: 400 };
const BOW = { x: 225, y: 378, w: 150, h: 175.7 };
const CLASP_AT = { x: 294.8, y: 27.1 };
// Solid points on the bow and on the upper chain (no stones there), for the animal helpers to stop at.
const BOW_PT = {
  knot: { x: 299.3, y: 436.2 },
  loopL: { x: 255.4, y: 425.5 },
  loopR: { x: 342.5, y: 421.2 },
  lowL: { x: 261.1, y: 474.1 },
  tailR: { x: 323.2, y: 503.3 },
  top: { x: 287.5, y: 418.0 },
};
const CHAIN_PT = {
  l1: { x: 241.0, y: 54.5 },
  l2: { x: 212.2, y: 90.9 },
  l3: { x: 196.4, y: 127.4 },
  r1: { x: 338.0, y: 54.5 },
  r2: { x: 374.5, y: 90.9 },
};
// Pencil line traced along the chain photo, for the drawing step.
const CHAIN_SKETCH = "M256.5,397.3 C255.9,396.1 254.5,392.4 253.2,390.0 C251.9,387.6 250.4,385.1 248.6,382.7 C246.8,380.3 244.4,377.8 242.4,375.4 C240.4,373.0 238.5,370.6 236.6,368.2 C234.7,365.8 232.8,363.3 231.0,360.9 C229.2,358.5 227.4,356.0 225.6,353.6 C223.8,351.2 222.1,348.7 220.4,346.3 C218.7,343.9 217.1,341.4 215.5,339.0 C213.9,336.6 212.3,334.1 210.8,331.7 C209.3,329.3 207.9,326.8 206.5,324.4 C205.1,322.0 203.8,319.5 202.6,317.1 C201.3,314.7 200.2,312.2 199.0,309.8 C197.8,307.4 196.7,304.9 195.7,302.5 C194.7,300.1 193.8,297.6 192.9,295.2 C192.0,292.8 191.1,290.3 190.3,287.9 C189.5,285.5 188.8,283.0 188.1,280.6 C187.4,278.2 186.8,275.7 186.2,273.3 C185.6,270.9 185.1,268.4 184.6,266.0 C184.1,263.6 183.8,261.1 183.4,258.7 C183.1,256.3 182.7,253.8 182.5,251.4 C182.3,249.0 182.2,246.5 182.1,244.1 C182.0,241.7 181.9,239.2 181.9,236.8 C181.9,234.4 181.9,232.0 181.9,229.6 C181.9,227.2 182.0,224.7 182.0,222.3 C182.0,219.9 182.1,217.4 182.1,215.0 C182.1,212.6 182.2,210.1 182.2,207.7 C182.2,205.3 182.2,202.8 182.2,200.4 C182.2,198.0 182.3,195.5 182.3,193.1 C182.3,190.7 182.3,188.2 182.4,185.8 C182.5,183.4 182.6,180.9 182.8,178.5 C183.0,176.1 183.2,173.6 183.5,171.2 C183.8,168.8 184.1,166.3 184.5,163.9 C184.9,161.5 185.4,159.0 186.0,156.6 C186.6,154.2 187.2,151.7 187.9,149.3 C188.6,146.9 189.4,144.4 190.3,142.0 C191.2,139.6 192.1,137.1 193.1,134.7 C194.1,132.3 195.2,129.8 196.2,127.4 C197.2,125.0 198.3,122.5 199.3,120.1 C200.3,117.7 201.3,115.2 202.3,112.8 C203.3,110.4 204.2,107.9 205.3,105.5 C206.4,103.1 207.4,100.6 208.6,98.2 C209.8,95.8 211.1,93.3 212.4,90.9 C213.8,88.5 215.2,86.1 216.7,83.7 C218.2,81.3 219.8,78.8 221.6,76.4 C223.3,74.0 225.1,71.5 227.2,69.1 C229.3,66.7 231.5,64.2 234.0,61.8 C236.5,59.4 238.7,56.9 242.0,54.5 C245.3,52.1 250.2,49.6 253.9,47.2 C257.6,44.8 261.0,42.3 264.0,39.9 C267.0,37.5 266.7,35.2 271.8,32.6 C276.9,30.0 288.3,24.1 294.8,24.1 C301.3,24.1 306.9,30.0 310.7,32.6 C314.5,35.2 314.9,37.5 317.5,39.9 C320.1,42.3 323.0,44.8 326.3,47.2 C329.6,49.6 334.0,52.1 337.4,54.5 C340.8,56.9 343.8,59.4 346.7,61.8 C349.6,64.2 352.2,66.7 354.7,69.1 C357.2,71.5 359.4,74.0 361.6,76.4 C363.8,78.8 366.0,81.3 368.0,83.7 C370.0,86.1 371.9,88.5 373.8,90.9 C375.7,93.3 377.4,95.8 379.1,98.2 C380.8,100.6 382.4,103.1 384.0,105.5 C385.6,107.9 387.1,110.4 388.5,112.8 C389.9,115.2 391.3,117.7 392.6,120.1 C393.9,122.5 395.2,125.0 396.3,127.4 C397.4,129.8 398.5,132.3 399.5,134.7 C400.5,137.1 401.5,139.6 402.4,142.0 C403.3,144.4 404.2,146.9 405.0,149.3 C405.8,151.7 406.6,154.2 407.3,156.6 C408.0,159.0 408.7,161.5 409.3,163.9 C409.9,166.3 410.6,168.8 411.1,171.2 C411.7,173.6 412.1,176.1 412.6,178.5 C413.1,180.9 413.5,183.4 413.9,185.8 C414.3,188.2 414.7,190.7 415.0,193.1 C415.3,195.5 415.6,198.0 415.9,200.4 C416.1,202.8 416.3,205.3 416.5,207.7 C416.7,210.1 416.9,212.6 417.0,215.0 C417.1,217.4 417.3,219.9 417.4,222.3 C417.5,224.7 417.4,227.2 417.4,229.6 C417.4,232.0 417.5,234.4 417.4,236.8 C417.3,239.2 417.2,241.7 417.0,244.1 C416.8,246.5 416.6,249.0 416.4,251.4 C416.2,253.8 415.9,256.3 415.6,258.7 C415.3,261.1 414.9,263.6 414.5,266.0 C414.1,268.4 413.8,270.9 413.4,273.3 C413.0,275.7 412.5,278.2 411.9,280.6 C411.3,283.0 410.6,285.5 410.0,287.9 C409.4,290.3 408.7,292.8 408.0,295.2 C407.3,297.6 406.6,300.1 405.8,302.5 C405.0,304.9 404.2,307.4 403.3,309.8 C402.4,312.2 401.5,314.7 400.5,317.1 C399.5,319.5 398.6,322.0 397.5,324.4 C396.4,326.8 395.3,329.3 394.2,331.7 C393.1,334.1 391.9,336.6 390.7,339.0 C389.5,341.4 388.2,343.9 386.9,346.3 C385.6,348.7 384.1,351.2 382.7,353.6 C381.3,356.0 379.9,358.5 378.4,360.9 C376.9,363.3 375.3,365.8 373.7,368.2 C372.1,370.6 370.4,373.0 368.6,375.4 C366.8,377.8 364.9,380.3 362.8,382.7 C360.8,385.1 358.6,387.6 356.3,390.0 C354.0,392.4 351.2,394.9 348.9,397.3 C346.6,399.7 344.4,402.2 342.7,404.6 C341.0,407.0 339.2,410.7 338.5,411.9";
// Crystals sit on the chain's real curve, growing toward the bow.
const STONES = [{"x": 186.7, "y": 149.3, "r": 6.0}, {"x": 182.8, "y": 176.8, "r": 6.6}, {"x": 182.2, "y": 204.6, "r": 7.2}, {"x": 181.9, "y": 232.3, "r": 7.8}, {"x": 183.5, "y": 260.0, "r": 8.4}, {"x": 189.9, "y": 287.0, "r": 9.1}, {"x": 200.3, "y": 312.8, "r": 9.7}, {"x": 214.1, "y": 336.9, "r": 10.3}, {"x": 230.0, "y": 359.6, "r": 10.9}, {"x": 245.0, "y": 382.7, "r": 11.5}, {"x": 406.4, "y": 149.3, "r": 6.0}, {"x": 412.1, "y": 175.9, "r": 6.6}, {"x": 416.1, "y": 202.9, "r": 7.2}, {"x": 417.5, "y": 230.1, "r": 7.8}, {"x": 415.8, "y": 257.3, "r": 8.4}, {"x": 411.1, "y": 284.1, "r": 9.1}, {"x": 403.2, "y": 310.2, "r": 9.7}, {"x": 392.5, "y": 335.3, "r": 10.3}, {"x": 379.4, "y": 359.2, "r": 10.9}, {"x": 366.1, "y": 382.7, "r": 11.5}].map((st, i) => ({ ...st, img: `stone-${"abc"[i % 3]}.webp` }));
// Set from the bow outwards, alternating sides.
const SET_ORDER = STONES.map((st, i) => ({ i, d: -st.y })).sort((p, q) => p.d - q.d).map((o) => o.i);
const STONE_COUNT = STONES.length;

const MATERIALS = [
  { label: "Gold chain", sub: "From a New York maker", img: "bench-chain.webp", x: 30, y: 60, w: 140, h: 125, blend: false },
  { label: "Vintage crystal", sub: "From twenty years of archive", img: "bench-stones.webp", x: 22, y: 270, w: 156, h: 126, blend: true },
  { label: "Round brilliants", sub: "Sorted by hand", img: "bench-brilliant.webp", x: 457, y: 70, w: 96, h: 96, blend: false },
  { label: "The clasp", sub: "Fitted with a magnet", img: "clasp.webp", x: 450, y: 280, w: 110, h: 110, blend: false },
];

// ---------- helpers ----------
const fmtHours = (h: number) => {
  const whole = Math.floor(h + 1e-6);
  const min = Math.round((h - whole) * 60);
  return min === 60 ? `${whole + 1} h 00 min` : `${whole} h ${String(min).padStart(2, "0")} min`;
};
const fmtClock = (ms: number) => {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
};
// "6 hours", "30 min", "1 h 30 min"
const hoursLabel = (h: number) => {
  if (Number.isInteger(h)) return `${h} ${h === 1 ? "hour" : "hours"}`;
  const whole = Math.floor(h);
  const min = Math.round((h - whole) * 60);
  return whole ? `${whole} h ${min} min` : `${min} min`;
};
// The layered photos sit in this box inside the 600 x 560 stage.
const LAYER_BOX = { x: 90, y: 70, w: 420, h: 420 };
const clamp01 = (n: number) => Math.max(0, Math.min(1, n));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

type Phase = "intro" | "play" | "done";

export default function BehrAtelier({ rsvpHref, shopHref, assets }: { rsvpHref: string; shopHref: string; assets: string }) {
  const reduce = useReducedMotion();
  const [phase, setPhase] = useState<Phase>("intro");
  const [buildId, setBuildId] = useState<Build["id"]>("suite");
  const build = BUILDS.find((b) => b.id === buildId)!;
  const STEPS = build.steps;
  const TOTAL_HOURS = STEPS.reduce((a, s) => a + s.hours, 0);
  const isSuite = build.id === "suite";
  const [step, setStep] = useState(0);
  const [clicks, setClicks] = useState(0); // within current step
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const [finishedMs, setFinishedMs] = useState<number | null>(null);
  const [deltas, setDeltas] = useState<{ id: number; text: string }[]>([]);
  const [shine, setShine] = useState(0);
  const [showNotes, setShowNotes] = useState(false);
  const deltaId = useRef(0);
  const svgRef = useRef<SVGSVGElement>(null);
  const [helpers, setHelpers] = useState<Helper[]>([]);
  const helperId = useRef(0);
  const actionRef = useRef<HTMLButtonElement>(null);
  // Keep keyboard focus on the step's button without scrolling the page.
  useEffect(() => {
    if (phase !== "play") return;
    const t = setTimeout(() => actionRef.current?.focus({ preventScroll: true }), 450);
    return () => clearTimeout(t);
  }, [phase, step]);

  // Atelier hours, animated.
  const hoursTarget = useMemo(() => {
    const done = STEPS.slice(0, step).reduce((a, s) => a + s.hours, 0);
    const cur = STEPS[step] ? (STEPS[step].hours / STEPS[step].clicks) * clicks : 0;
    return phase === "done" ? TOTAL_HOURS : done + cur;
  }, [step, clicks, phase, buildId]);
  const hoursMV = useMotionValue(0);
  const [hoursShown, setHoursShown] = useState(0);
  useMotionValueEvent(hoursMV, "change", (v) => setHoursShown(v));
  useEffect(() => {
    const c = animate(hoursMV, hoursTarget, { duration: reduce ? 0 : 0.9, ease: [0.22, 1, 0.36, 1] });
    return () => c.stop();
  }, [hoursTarget, reduce]);

  // Visitor's own time.
  useEffect(() => {
    if (phase !== "play" || startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase, startedAt]);

  const progress = (i: number) => (step > i || phase === "done" ? 1 : step === i ? clicks / STEPS[i].clicks : 0);
  const sketchP = progress(0);
  const waxP = progress(1);
  const sourceP = progress(2);
  const castP = progress(3);
  const setP = progress(4);
  const claspP = progress(5);
  const assembleP = progress(6);
  const lastP = progress(STEPS.length - 1);
  const avgP = (ids: number[]) => ids.reduce((a, i) => a + progress(i), 0) / ids.length;
  const stonesSet = Math.round(setP * STONE_COUNT);
  const setIds = new Set(SET_ORDER.slice(0, stonesSet));

  // Switch to another tier's build. Always starts it from the beginning.
  function pick(id: Build["id"]) {
    if (id === buildId && phase !== "done") return;
    setBuildId(id);
    setPhase("intro");
    setStep(0);
    setClicks(0);
    setStartedAt(null);
    setFinishedMs(null);
    setHelpers([]);
    setShowNotes(false);
    hoursMV.set(0);
  }

  function begin() {
    setPhase("play");
    setStep(0);
    setClicks(0);
    setStartedAt(null);
    setFinishedMs(null);
    hoursMV.set(0);
    // Bring the game up under the sticky header so the corner counter sits beside it.
    requestAnimationFrame(() =>
      document.querySelector(".jb-product")?.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }),
    );
  }

  // Which animal helps with each step, where on the necklace this click lands, and what it carries.
  // Every stop is a point on the necklace itself: on the chain, a stone, the clasp,
  // or solid gold on the bow (points measured from the cut-out photos).
  function helperTarget(si: number, n: number): { x: number; y: number; prop?: Prop } {
    const id = STEPS[si].id;
    if (build.layers) {
      // Every stop is a measured point on the photo: the part of the piece this step works on.
      const L = build.layers;
      const kind = STEPS[si].prop;
      const prop: Prop | undefined = kind ? { kind } : undefined;
      const stops = L.stops[si];
      if (stops === "stones") {
        // land on the most prominent crystal this click sets (alternating sides when they match)
        const per = (k: number) => Math.round((k / STEPS[si].clicks) * L.stones.length);
        const group = L.stones.slice(per(n - 1), Math.max(per(n - 1) + 1, per(n)));
        const big = Math.max(...group.map((g) => g.r));
        const best = group.filter((g) => g.r === big);
        const st = best[n % 2 ? 0 : best.length - 1];
        return { x: st.x, y: st.y, prop: { kind: "img", href: assets + "stone-a.webp", size: 16 } };
      }
      if (stops === "bench") {
        const bn = L.bow.bench!;
        const rel = [BOW_REL.knot, BOW_REL.loopL, BOW_REL.tail][(n - 1) % 3];
        return { x: bn.x + rel[0] * bn.w, y: bn.y + rel[1] * bn.w * BOW_RATIO, prop };
      }
      const pt = stops[(n - 1) % stops.length];
      return { x: pt.x, y: pt.y, prop: pt.img ? { kind: "img", href: assets + pt.img, size: 30 } : prop };
    }
    const stone = (i: number) => STONES[i];
    if (id === "sketch") return { ...[CHAIN_PT.l2, CHAIN_PT.r2, CLASP_AT, BOW_PT.knot][n - 1], prop: { kind: "pencil" } };
    if (id === "wax") return { ...[BOW_PT.loopL, BOW_PT.loopR, BOW_PT.knot, BOW_PT.lowL, BOW_PT.tailR][n - 1], prop: { kind: "wax" } };
    if (id === "source") {
      // The magpie flies each material to where it will be used.
      const m = MATERIALS[n - 1];
      const at = [CHAIN_PT.l3, stone(5), stone(15), CLASP_AT][n - 1];
      return { x: at.x, y: at.y, prop: { kind: "img", href: assets + m.img, size: 26 } };
    }
    if (id === "cast") return { ...[BOW_PT.knot, CHAIN_PT.l1, CHAIN_PT.r1, BOW_PT.tailR][n - 1], prop: { kind: "flame" } };
    if (id === "set") {
      const count = Math.round((n / STEPS[si].clicks) * STONE_COUNT);
      const st = STONES[SET_ORDER[Math.max(0, count - 1)]];
      return { x: st.x, y: st.y, prop: { kind: "img", href: assets + st.img, size: 16 } };
    }
    if (id === "clasp") return { x: CLASP_AT.x, y: CLASP_AT.y };
    if (id === "assemble") return { ...[stone(9), stone(19), BOW_PT.top][n - 1], prop: { kind: "ring" } };
    return { ...[BOW_PT.loopR, stone(3), BOW_PT.lowL][n - 1], prop: { kind: "sparkle" } };
  }
  function sendHelper(si: number, n: number) {
    if (reduce || !svgRef.current) return;
    const r = svgRef.current.getBoundingClientRect();
    const k = Math.min(r.width / 600, r.height / 560);
    const ox = r.left + (r.width - 600 * k) / 2;
    const oy = r.top + (r.height - 560 * k) / 2;
    const t = helperTarget(si, n);
    // Entrances rotate around all four sides of the screen.
    const id = ++helperId.current;
    const from = (["left", "top", "right", "bottom"] as const)[(id - 1) % 4];
    const dir: 1 | -1 = from === "right" ? -1 : 1; // the sprite flips / rotates itself to face its direction of travel
    const h: Helper = {
      id,
      kind: STEPS[si].helper,
      dir,
      from,
      tx: ox + t.x * k,
      ty: oy + t.y * k,
      k: Math.max(0.62, Math.min(1.4, k * 1.25)),
      prop: t.prop,
    };
    setHelpers((list) => [...list.slice(-5), h]);
  }

  function work() {
    if (phase !== "play") return;
    const s = STEPS[step];
    const t = Date.now();
    if (startedAt === null) setStartedAt(t);
    setNow(t);
    const per = s.hours / s.clicks;
    const id = ++deltaId.current;
    setDeltas((d) => [...d.slice(-3), { id, text: `+${fmtHours(per)}` }]);
    setTimeout(() => setDeltas((d) => d.filter((x) => x.id !== id)), 1400);
    if (step === STEPS.length - 1) setShine((n) => n + 1);

    const next = clicks + 1;
    sendHelper(step, next);
    if (next < s.clicks) return setClicks(next);
    if (step < STEPS.length - 1) {
      setClicks(next);
      // Let the last click of a step land before moving on.
      setTimeout(() => {
        setStep((x) => x + 1);
        setClicks(0);
      }, reduce ? 0 : 650);
    } else {
      setClicks(next);
      setFinishedMs(t - (startedAt ?? t));
      setTimeout(() => setPhase("done"), reduce ? 0 : 1100);
    }
  }

  const cur = STEPS[step];
  const stepHoursDone = phase === "play" ? (cur.hours / cur.clicks) * clicks : 0;
  const yourMs = finishedMs ?? (startedAt ? now - startedAt : 0);
  const spring = reduce ? { duration: 0 } : { type: "spring" as const, stiffness: 260, damping: 18 };

  const waxColor = "#6d8a70";

  const stepState = (i: number) => (phase === "done" || i < step ? "done" : phase === "play" && i === step ? "now" : "");

  return (
    <div className={`jb jb--${phase}`}>
      {/* Collection header, laid out like the shop's "Shop All" page */}
      <section className="jb-coll">
        <h1 className="jb-coll-title">{build.name}</h1>
        <p className="jb-coll-desc">{build.desc}</p>
      </section>

      {/* One build per tier of the pyramid */}
      <nav className="jb-tiers" aria-label="Three pieces, one for each tier of the house">
        {BUILDS.map((b) => (
          <button key={b.id} className={`jb-tier ${b.id === buildId ? "on" : ""}`} aria-pressed={b.id === buildId} onClick={() => pick(b.id)}>
            <span className="jb-tier-meta">{b.tier}</span>
            <span className="jb-tier-name">{b.tab}</span>
            <span className="jb-tier-sub">{b.consumer}</span>
          </button>
        ))}
      </nav>

      <div className="jb-toolbar">
        <div className="jb-toolbar-left">
          <span className="jb-count">
            {phase === "intro" ? `${STEPS.length} steps` : phase === "done" ? "Complete" : `Step ${step + 1} of ${STEPS.length}`}
          </span>
          <span className="jb-toolbar-sep" />
          <span className="jb-toolbar-label">
            <span aria-hidden="true">+</span> {phase === "play" ? cur.title : "How it's made"}
          </span>
        </div>
        <div className="jb-toolbar-right">
          <span className="jb-toolbar-label">{build.edition[0]}:</span> <span className="jb-count">{build.edition[1]}</span>
        </div>
      </div>

      {/* Hours counter, fixed in the corner */}
      <AnimatePresence>
        {phase !== "intro" && (
          <motion.aside className="jb-hud" aria-live="polite" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="jb-hud-main">
              <div className="jb-hud-label">Hours by hand</div>
              <div className="jb-hud-total">{fmtHours(hoursShown)}</div>
            </div>
            <div className="jb-hud-bar">
              <motion.span animate={{ scaleX: hoursShown / TOTAL_HOURS }} transition={{ duration: 0 }} />
            </div>
            <div className="jb-hud-rows">
              {phase === "play" && (
                <div className="jb-hud-row">
                  <span>This step</span>
                  <span>
                    {fmtHours(stepHoursDone)} / {hoursLabel(cur.hours)}
                  </span>
                </div>
              )}
              <div className="jb-hud-row">
                <span>Your time</span>
                <span>{fmtClock(yourMs)}</span>
              </div>
            </div>
            {phase === "play" && (
              <button className="jb-btn jb-btn--block jb-hud-action" onClick={work} aria-label={`${cur.verb} (step ${step + 1} of ${STEPS.length})`}>
                {cur.id === "set" ? `${cur.verb} (${stonesSet}/${STONE_COUNT})` : cur.verb} <span aria-hidden="true">+</span>
              </button>
            )}
            <div className="jb-deltas" aria-hidden="true">
              <AnimatePresence>
                {deltas.map((d) => (
                  <motion.span
                    key={d.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -12 }}
                    transition={{ duration: 0.45 }}
                  >
                    {d.text}
                  </motion.span>
                ))}
              </AnimatePresence>
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* Product-page layout: image tile left, details right */}
      <section className="jb-product">
        <motion.div
          className="jb-stage"
          onClick={work}
          role="presentation"
          animate={{ scale: phase === "intro" ? 0.985 : 1 }}
          transition={{ duration: 0.8 }}
        >
        <svg ref={svgRef} viewBox="0 0 600 560" className="jb-svg" aria-label={`${build.name}, in progress`} role="img">
          <defs>
            <radialGradient id="heat" cx="0.5" cy="0.5" r="0.5">
              <stop offset="0" stopColor="#ffb347" stopOpacity="0.85" />
              <stop offset="1" stopColor="#ff6a00" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="sheen" x1="0" y1="0" x2="1" y2="0">
              <stop offset="0" stopColor="#fff" stopOpacity="0" />
              <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
              <stop offset="1" stopColor="#fff" stopOpacity="0" />
            </linearGradient>
            <filter id="soft" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="10" />
            </filter>
            {/* the chain is revealed top to bottom as it is cast */}
            <clipPath id="castClip">
              <motion.rect x="0" y="0" width="600" initial={false} animate={{ height: castP * 560 }} transition={{ duration: 0.8 }} />
            </clipPath>
            {/* the bow drawing wipes in as it is drawn */}
            <clipPath id="sketchClip">
              <motion.rect
                x="0"
                y="0"
                width="600"
                initial={false}
                animate={{ height: phase === "intro" ? 560 : clamp01(sketchP * 1.7 - 0.5) * 560 }}
                transition={{ duration: 0.7 }}
              />
            </clipPath>
            {/* layered photo builds: the pencil version wipes in as it is drawn */}
            <clipPath id="layerClip">
              <motion.rect x="0" y="0" width="600" initial={false} animate={{ height: phase === "intro" ? 560 : sketchP * 560 }} transition={{ duration: 0.7 }} />
            </clipPath>
          </defs>
          {/* tile colour inside the SVG so multiplied photos blend into it */}
          <rect width="600" height="560" fill="#f6f6f6" />

          {isSuite && (
            <>
          {/* 1. Pencil drawing (also the faint preview on the intro) */}
          <motion.g initial={false} animate={{ opacity: phase === "intro" ? 0.55 : castP > 0 ? mix(0.8, 0, castP) : 0.9 }} transition={{ duration: 0.6 }}>
            <motion.path
              d={CHAIN_SKETCH}
              fill="none"
              stroke="#6d675e"
              strokeWidth="1.1"
              strokeLinecap="round"
              initial={false}
              animate={{ pathLength: phase === "intro" ? 1 : clamp01(sketchP * 2) }}
              transition={{ duration: 0.7 }}
            />
            <g clipPath="url(#sketchClip)">
              <image href={assets + "bow-sketch.webp"} x={BOW.x} y={BOW.y} width={BOW.w} height={BOW.h} />
            </g>
          </motion.g>

          {/* 4. The gold chain, revealed as it is cast */}
          <g clipPath="url(#castClip)">
            <image href={assets + "chain.webp"} x={CHAIN.x} y={CHAIN.y} width={CHAIN.w} height={CHAIN.h} />
          </g>

          {/* 6. Clasp: a ring around the real clasp on the chain */}
          <motion.circle
            cx={CLASP_AT.x}
            cy={CLASP_AT.y}
            r="16"
            fill="none"
            stroke="#a8853b"
            strokeWidth="1.2"
            initial={false}
            animate={{ opacity: step === 5 && phase === "play" ? 1 : 0, scale: claspP >= 1 ? [1, 1.6, 1] : 1 }}
            style={{ transformOrigin: `${CLASP_AT.x}px ${CLASP_AT.y}px` }}
            transition={{ duration: 0.8 }}
          />

          {/* 5. Crystals, set one by one along the chain */}
          {STONES.map((st, i) => {
            const on = setIds.has(i);
            return (
              <motion.g
                key={i}
                initial={false}
                animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.2 }}
                transition={spring}
                style={{ transformOrigin: `${st.x}px ${st.y}px` }}
              >
                <circle cx={st.x} cy={st.y} r={st.r + 1.4} fill="#c3a05c" />
                <image href={assets + st.img} x={st.x - st.r} y={st.y - st.r} width={st.r * 2} height={st.r * 2} />
              </motion.g>
            );
          })}

          {/* The bow: drawn, carved in wax, cast in gold, then joined (swings) */}
          <motion.g
            key={step === 6 ? `swing-${clicks}` : "still"}
            style={{ transformOrigin: `${BOW.x + BOW.w / 2}px ${BOW.y + 10}px` }}
            animate={step === 6 && clicks > 0 && !reduce ? { rotate: [0, -5, 3.5, -1.5, 0] } : { rotate: 0 }}
            transition={{ duration: 1.2, ease: "easeOut" }}
          >
            <motion.ellipse
              cx={BOW.x + BOW.w / 2}
              cy={BOW.y + BOW.h / 2}
              rx="110"
              ry="90"
              fill="url(#heat)"
              filter="url(#soft)"
              initial={false}
              animate={{ opacity: step === 3 && phase === "play" ? Math.sin(Math.PI * clamp01(castP)) * 0.9 + 0.1 * (castP < 1 ? 1 : 0) : 0 }}
              transition={{ duration: 0.6 }}
            />
            <motion.image
              href={assets + "bow-wax.webp"}
              x={BOW.x}
              y={BOW.y}
              width={BOW.w}
              height={BOW.h}
              initial={false}
              animate={{ opacity: waxP * (1 - castP), scale: 0.92 + 0.08 * waxP }}
              style={{ transformOrigin: `${BOW.x + BOW.w / 2}px ${BOW.y + BOW.h / 2}px` }}
              transition={{ duration: 0.6 }}
            />
            <motion.image
              href={assets + "bow.webp"}
              x={BOW.x}
              y={BOW.y}
              width={BOW.w}
              height={BOW.h}
              initial={false}
              animate={{ opacity: castP }}
              transition={{ duration: 0.8 }}
            />
            {/* wax shavings while carving */}
            {step === 1 &&
              Array.from({ length: clicks }).map((_, i) => (
                <motion.circle
                  key={i}
                  r="2.2"
                  fill="#6f8f72"
                  initial={{ cx: 300, cy: 460, opacity: 1 }}
                  animate={{ cx: 300 + (i % 2 ? 1 : -1) * (70 + i * 16), cy: 540, opacity: 0 }}
                  transition={{ duration: 0.9 }}
                />
              ))}
          </motion.g>

          {/* 3. Materials on the bench */}
          <motion.g initial={false} animate={{ opacity: step >= 2 && castP < 1 && phase === "play" ? 1 : 0 }} transition={{ duration: 0.6 }}>
            {MATERIALS.map((m, i) => {
              const shown = sourceP * MATERIALS.length > i;
              return (
                <motion.g key={m.label} initial={false} animate={{ opacity: shown ? 1 : 0, y: shown ? 0 : 12 }} transition={spring}>
                  <image
                    href={assets + m.img}
                    x={m.x}
                    y={m.y}
                    width={m.w}
                    height={m.h}
                    preserveAspectRatio="xMidYMid meet"
                    style={m.blend ? { mixBlendMode: "multiply" } : undefined}
                  />
                  <text x={m.x + m.w / 2} y={m.y + m.h + 20} className="jb-svg-label" textAnchor="middle">
                    {m.label}
                  </text>
                  <text x={m.x + m.w / 2} y={m.y + m.h + 34} className="jb-svg-sub" textAnchor="middle">
                    {m.sub}
                  </text>
                </motion.g>
              );
            })}
          </motion.g>

          {/* 6. Clasp close-up (photo) */}
          <motion.g initial={false} animate={{ opacity: step === 5 && phase === "play" ? 1 : 0 }} transition={{ duration: 0.5 }}>
            <line x1={CLASP_AT.x + 14} y1={CLASP_AT.y + 6} x2="455" y2="95" stroke="#b9b9b9" strokeWidth="0.8" />
            <circle cx="510" cy="150" r="64" fill="#fff" stroke="#d6d6d6" />
            <image href={assets + "clasp.webp"} x="450" y="90" width="120" height="120" />
            <motion.circle
              cx="510"
              cy="150"
              r="64"
              fill="none"
              stroke="#a8853b"
              style={{ transformOrigin: "510px 150px" }}
              initial={false}
              animate={claspP >= 1 ? { scale: [1, 1.25], opacity: [0.9, 0] } : { scale: 1, opacity: 0 }}
              transition={{ duration: 0.8 }}
            />
            <text x="510" y="236" className="jb-svg-sub" textAnchor="middle">
              the clasp, close up
            </text>
          </motion.g>

          {/* The rest of the suite: earrings and brooch, cast from the same carving */}
          <motion.g initial={false} animate={{ opacity: castP }} transition={{ duration: 0.8 }}>
            {[70, 122].map((x) => (
              <g key={x}>
                <image href={assets + "bow.webp"} x={x - 21} y={462} width={42} height={49.2} />
                <motion.g
                  initial={false}
                  animate={{ opacity: setP >= 1 ? 1 : 0, scale: setP >= 1 ? 1 : 0.2 }}
                  transition={spring}
                  style={{ transformOrigin: `${x}px 452px` }}
                >
                  <circle cx={x} cy={452} r={9.4} fill="#c3a05c" />
                  <image href={assets + "stone-a.webp"} x={x - 8} y={444} width={16} height={16} />
                </motion.g>
              </g>
            ))}
            <text x={96} y={534} className="jb-svg-sub" textAnchor="middle">
              the earrings
            </text>
            <text x={500} y={410} className="jb-svg-sub" textAnchor="middle">
              the brooch
            </text>
            <image href={assets + "bow.webp"} x={464} y={418} width={72} height={84.3} />
          </motion.g>
            </>
          )}

          {/* Builds made from three aligned photos: pencil, in progress, finished.
              The finished photo shows through a mask that opens where the work has been done. */}
          {build.layers &&
            (() => {
              const L = build.layers;
              const play = phase !== "intro";
              const midP = avgP(L.midSteps);
              const bench = L.bow.bench;
              // A bow that is carried over from the bench arrives whole on the first click; one cast in place builds up.
              const bowP = bench ? (progress(L.bow.step) > 0 ? 1 : 0) : progress(L.bow.step);
              // Changes wait for the helper to reach the piece (it arrives about 0.9 s after the click).
              const arrive = reduce ? 0 : 0.9;
              const setLP = progress(L.setStep);
              const restP = progress(L.restStep);
              const setCount = Math.round(setLP * L.stones.length);
              const benchP = bench ? progress(bench.step) * (1 - bowP) : 0;
              const at = { x: LAYER_BOX.x, y: LAYER_BOX.y, width: LAYER_BOX.w, height: LAYER_BOX.h };
              const maskId = `jb-done-${build.id}`;
              return (
                <g key={build.id}>
                  <mask id={maskId} maskUnits="userSpaceOnUse" x={at.x} y={at.y} width={at.width} height={at.height}>
                    <motion.rect {...at} fill="#fff" initial={false} animate={{ opacity: restP }} transition={{ duration: 0.8 }} />
                    <motion.ellipse
                      cx={L.bow.cx}
                      cy={L.bow.cy}
                      rx={L.bow.rx}
                      ry={L.bow.ry}
                      fill="#fff"
                      initial={false}
                      animate={{ opacity: bowP }}
                      transition={{ duration: 0.6, delay: arrive }}
                    />
                    {L.stones.map((st, i) => (
                      <motion.circle
                        key={i}
                        cx={st.x}
                        cy={st.y}
                        r={st.r}
                        fill="#fff"
                        initial={false}
                        animate={{ opacity: i < setCount ? 1 : 0 }}
                        transition={{ duration: 0.35, delay: arrive + (reduce ? 0 : Math.min(0.4, (i % 10) * 0.04)) }}
                      />
                    ))}
                  </mask>
                  <g clipPath="url(#layerClip)">
                    <motion.image
                      href={assets + L.sketch}
                      {...at}
                      initial={false}
                      animate={{ opacity: phase === "intro" ? 0.6 : mix(0.95, 0, clamp01(midP * 1.4)) }}
                      transition={{ duration: 0.6 }}
                    />
                  </g>
                  <motion.image href={assets + L.mid} {...at} initial={false} animate={{ opacity: play ? midP : 0 }} transition={{ duration: 0.7 }} />
                  <motion.image
                    href={assets + L.final}
                    {...at}
                    mask={`url(#${maskId})`}
                    initial={false}
                    animate={{ opacity: play && midP > 0 ? 1 : 0 }}
                    transition={{ duration: 0.4 }}
                  />
                  {bench && (
                    <motion.g initial={false} animate={{ opacity: play ? benchP : 0 }} transition={{ duration: 0.5, delay: bowP ? 0 : arrive }}>
                      <image href={assets + "bow.webp"} x={bench.x} y={bench.y} width={bench.w} height={bench.w * BOW_RATIO} />
                      <text x={bench.x + bench.w / 2} y={bench.y + bench.w * BOW_RATIO + 16} className="jb-svg-sub" textAnchor="middle">
                        the bow, cast
                      </text>
                    </motion.g>
                  )}
                  {L.ring && (
                    <motion.circle
                      cx={L.ring.x}
                      cy={L.ring.y}
                      r={L.ring.r}
                      fill="none"
                      stroke="#a8853b"
                      strokeWidth="1.2"
                      initial={false}
                      animate={{
                        opacity: step === L.ring.step && phase === "play" ? 1 : 0,
                        scale: progress(L.ring.step) >= 1 ? [1, 1.5, 1] : 1,
                      }}
                      style={{ transformOrigin: `${L.ring.x}px ${L.ring.y}px` }}
                      transition={{ duration: 0.8 }}
                    />
                  )}
                </g>
              );
            })()}

          {/* 8. Polish + edition number */}
          <motion.rect
            key={shine}
            x="-200"
            y="0"
            width="180"
            height="560"
            fill="url(#sheen)"
            style={{ mixBlendMode: "soft-light" }}
            initial={{ x: -200, opacity: 0 }}
            animate={shine ? { x: 720, opacity: [0, 1, 0] } : {}}
            transition={{ duration: 1.1, ease: "easeInOut" }}
          />
          <motion.text
            x="574"
            y="540"
            textAnchor="end"
            className="jb-svg-edition"
            initial={false}
            animate={{ opacity: lastP >= 1 && phase !== "intro" ? 1 : 0, y: lastP >= 1 ? 0 : 6 }}
            transition={{ duration: 0.9, delay: 0.2 }}
          >
            {build.stamp}
          </motion.text>
        </svg>
        </motion.div>

        <div className="jb-details">
          <AnimatePresence mode="wait">
            {phase === "intro" && (
              <motion.div key="intro" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.5 }}>
                <p className="jb-kicker">{build.kicker}</p>
                <h2 className="jb-display">{build.headline}</h2>
                <p className="jb-body">{build.intro}</p>
                <dl className="jb-specs">
                  {build.specs.map(([k, v]) => (
                    <div key={k}>
                      <dt>{k}</dt>
                      <dd>{v}</dd>
                    </div>
                  ))}
                  <div>
                    <dt>Hours by hand</dt>
                    <dd>{hoursLabel(TOTAL_HOURS)}</dd>
                  </div>
                </dl>
                <button className="jb-btn" onClick={begin}>
                  Begin <span aria-hidden="true">+</span>
                </button>
                <p className="jb-fine">About a minute of your time. {hoursLabel(TOTAL_HOURS)} of ours.</p>
                <button className="jb-link jb-film-replay" onClick={() => window.dispatchEvent(new Event("jb-film-replay"))}>
                  Watch the film again
                </button>
              </motion.div>
            )}

            {phase === "play" && (
              <motion.div key={cur.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.4 }}>
                <p className="jb-kicker">
                  Step {String(step + 1).padStart(2, "0")} · {hoursLabel(cur.hours)}
                </p>
                <h2 className="jb-display">{cur.title}</h2>
                <p className="jb-body">{cur.copy}</p>
                <ul className="jb-tags" aria-label="Frameworks">
                  {cur.tags.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                <div className="jb-action">
                  <motion.button ref={actionRef} className="jb-btn" onClick={work} whileTap={reduce ? undefined : { scale: 0.97 }}>
                    {cur.id === "set" ? `${cur.verb} (${stonesSet}/${STONE_COUNT})` : cur.verb} <span aria-hidden="true">+</span>
                  </motion.button>
                  <span className="jb-clicks" aria-label={`${clicks} of ${cur.clicks}`}>
                    {Array.from({ length: cur.clicks }).map((_, i) => (
                      <i key={i} className={i < clicks ? "on" : ""} />
                    ))}
                  </span>
                </div>
                <p className="jb-fine">Tip: you can also click the piece.</p>
              </motion.div>
            )}

            {phase === "done" && (
              <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, delay: 0.2 }}>
                <p className="jb-kicker">
                  {build.name} · {build.stamp}
                </p>
                <h2 className="jb-display">You made it in {fmtClock(yourMs)}.</h2>
                <p className="jb-body">{build.done}</p>
                <p className="jb-body">{build.next}</p>
                <a className="jb-btn" href={rsvpHref}>
                  {isSuite ? "RSVP for the first showing" : "Request an invitation"} <span aria-hidden="true">+</span>
                </a>
                <div className="jb-next-tier">
                  <span className="jb-fine">Make another piece:</span>
                  {BUILDS.filter((b) => b.id !== buildId).map((b) => (
                    <button key={b.id} className="jb-link" onClick={() => pick(b.id)}>
                      {b.tab}
                    </button>
                  ))}
                </div>
                <div className="jb-final-links">
                  <a className="jb-link" href={shopHref}>
                    Explore the collection
                  </a>
                  <button className="jb-link" onClick={begin}>
                    Make it again
                  </button>
                  <button className="jb-link" onClick={() => window.dispatchEvent(new Event("jb-film-replay"))}>
                    Watch the film
                  </button>
                </div>
                <button className="jb-notes-toggle" onClick={() => setShowNotes((v) => !v)} aria-expanded={showNotes}>
                  {showNotes ? "Hide" : "Show"} the frameworks behind this page
                </button>
                <AnimatePresence>
                  {showNotes && (
                    <motion.div className="jb-notes" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
                      <p>
                        <strong>Why a game.</strong> A nod to Hermès's 2011 website game: digital craftsmanship and cultural relevance without
                        selling anything. There are no prices or carts on this page.
                      </p>
                      <p>
                        <strong>Why a film.</strong> The page opens on a short winter film of the Behr being made. Marketing is not
                        communications, so the film does not stand alone: it uses one lever, communications, to serve one offer, the Nº 01
                        to 50 edition and its studio showing. It shows the process step by step because the product is the result of the
                        process. What plays here is the animatic for a film to be commissioned from a named hand animator, the way Prada
                        worked with John Pomeroy and Dior with Sylvain Chomet for holiday 2026. That name is the borrowed cultural capital.
                      </p>
                      <p>
                        <strong>The pyramid: {build.tier.toLowerCase()}.</strong> {build.consumer}. {build.role} The three pieces on this
                        page map the house onto the pyramid: the suite is inaccessible luxury and survives the trends, the Juliet cap is
                        intermediary luxury and belongs to the luxurious world, and the clip is accessible luxury and has to differentiate
                        from premium products.
                      </p>
                      <p>
                        <strong>Price logic.</strong> {build.price}
                      </p>
                      <table className="jb-lv">
                        <caption>LV Challenge check: {build.tab}</caption>
                        <tbody>
                          {build.lv.map((r) => (
                            <tr key={r.col}>
                              <th scope="row">{r.col}</th>
                              <td className={`jb-lv-${r.v}`}>{r.v === "yes" ? "Holds" : "Watch"}</td>
                              <td>{r.why}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                      <p>
                        <strong>Physical rarity → perceived rarity.</strong> The production side of the Luxury Business Model is strong at
                        Jennifer Behr but invisible to the customer. Each step surfaces one element: IP and design, skilled labor, rare raw
                        materials, a controlled supply chain, specialized tools, proprietary processes, the factory at its original location,
                        and a limited collection.
                      </p>
                      <p>
                        <strong>ASCEND.</strong> Art (the founder's sculpture training), design (the carved bow), science (materials) and
                        engineering (the hair-magnet clasp) meet in one piece.
                      </p>
                      <p>
                        <strong>AO Grid: Educate.</strong> Teaching the process moves visitors from novice toward expert. The RSVP turns that
                        into an in-person showing for the people who carry the story.
                      </p>
                      <p>
                        <strong>The first showing is at the studio.</strong> The factory at its original location is the strongest element of
                        the production side and the one clients never see, so the showing happens at the bench and not in a store. Fifty places,
                        one per piece, is <em>Expertize</em>: an insider experience for the clients, stylists, bridal planners and editors who
                        carry the story, in the way Lamborghini buyers follow their car down the line. It is sized for an atelier and needs no
                        outside venue.
                      </p>
                      <p className="jb-fine">Hours, materials, the edition size and the showing are illustrative assumptions for this prototype, not Jennifer Behr's real plans or production data.</p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </section>

      {/* The eight steps, as a product grid */}
      <section className="jb-grid-wrap" aria-label={`The making of ${build.name}`}>
        <div className="jb-toolbar jb-toolbar--grid">
          <div className="jb-toolbar-left">
            <span className="jb-count">The making</span>
          </div>
          <div className="jb-toolbar-right">
            <span className="jb-toolbar-label">Total:</span> <span className="jb-count">{hoursLabel(TOTAL_HOURS)}</span>
          </div>
        </div>
        <ul className="jb-grid">
          {STEPS.map((s, i) => (
            <li key={s.id} className={`jb-card ${stepState(i)}`}>
              <div className="jb-card-tile">
                <span className="jb-card-num">{String(i + 1).padStart(2, "0")}</span>
                <span className="jb-card-status">{stepState(i) === "done" ? "Done" : stepState(i) === "now" ? "In progress" : ""}</span>
              </div>
              <p className="jb-card-name">{s.title}</p>
              <p className="jb-card-meta">
                {hoursLabel(s.hours)} <span>{s.tags[0]}</span>
              </p>
            </li>
          ))}
        </ul>
      </section>
      <HelperLayer helpers={helpers} onDone={(id) => setHelpers((list) => list.filter((x) => x.id !== id))} />
    </div>
  );
}
