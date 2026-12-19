import fs from 'node:fs';
import path from 'node:path';
import type { DotShapeDefinition } from '../src/lib/types';

function f(n: number): string {
  return Number(n.toFixed(1)).toString();
}

function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const rad = (deg * Math.PI) / 180;
  return [cx + r * Math.cos(rad), cy + r * Math.sin(rad)];
}

function polyPath(pts: [number, number][], closed = true): string {
  if (pts.length === 0) return '';
  let d = `M ${f(pts[0][0])} ${f(pts[0][1])}`;
  for (let i = 1; i < pts.length; i++) {
    d += ` L ${f(pts[i][0])} ${f(pts[i][1])}`;
  }
  return closed ? `${d} Z` : d;
}

function circlePath(cx: number, cy: number, r: number, steps = 28): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    pts.push(polar(cx, cy, r, (i * 360) / steps));
  }
  return polyPath(pts, true);
}

function ellipsePath(cx: number, cy: number, rx: number, ry: number, steps = 28): string {
  const pts: [number, number][] = [];
  for (let i = 0; i < steps; i++) {
    const rad = (i * 2 * Math.PI) / steps;
    pts.push([cx + rx * Math.cos(rad), cy + ry * Math.sin(rad)]);
  }
  return polyPath(pts, true);
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number, steps = 16): string {
  const pts: [number, number][] = [];
  for (let i = 0; i <= steps; i++) {
    const deg = startDeg + ((endDeg - startDeg) * i) / steps;
    pts.push(polar(cx, cy, r, deg));
  }
  return polyPath(pts, false);
}

function starPoints(cx: number, cy: number, outerR: number, innerR: number, points: number, offsetDeg = -90): [number, number][] {
  const pts: [number, number][] = [];
  for (let i = 0; i < points * 2; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    pts.push(polar(cx, cy, r, offsetDeg + (i * 180) / points));
  }
  return pts;
}

function buildKidsShapes(): DotShapeDefinition[] {
  const starPts = starPoints(500, 500, 360, 155, 5);
  const crownPts: [number, number][] = [
    [160, 720],
    [120, 360],
    [300, 500],
    [380, 260],
    [500, 440],
    [620, 260],
    [700, 500],
    [880, 360],
    [840, 720],
  ];

  // Smiling Sun (12 rays alternating inner/outer)
  const sunPts = starPoints(500, 500, 370, 245, 12);

  // Cute Penguin outline
  const penguinOutline =
    'M 500 130 ' +
    'C 375 130 330 225 328 330 ' +
    'C 260 400 185 520 205 615 ' +
    'C 225 655 270 610 300 565 ' +
    'C 300 680 340 770 410 795 ' +
    'L 365 825 L 365 855 L 470 855 L 470 812 ' +
    'L 530 812 L 530 855 L 635 855 L 635 825 ' +
    'L 590 795 ' +
    'C 660 770 700 680 700 565 ' +
    'C 730 610 775 655 795 615 ' +
    'C 815 520 740 400 672 330 ' +
    'C 670 225 625 130 500 130 Z';

  return [
    // === 10 CARTOON HERO & STORYBOOK CHARACTERS ===
    {
      id: 'kids-paw-pup',
      ageGroup: 'kids',
      titleEn: 'Rescue Pup Hero (Paw Patrol Style)',
      titleFa: 'سگ امدادگر (پاو پاترول)',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 300 325 C 295 190 400 135 500 135 C 600 135 705 190 700 325 L 765 340 L 745 385 C 835 415 865 565 805 660 C 765 715 715 685 700 635 C 690 735 615 815 500 815 C 385 815 310 735 300 635 C 285 685 235 715 195 660 C 135 565 165 415 255 385 L 235 340 Z',
      ],
      hintPaths: [
        circlePath(410, 505, 28, 16),
        circlePath(590, 505, 28, 16),
        ellipsePath(500, 585, 42, 28, 16),
      ],
      coloringPaths: [
        // Peaked rescue patrol cap + brim + badge
        'M 255 385 Q 500 340 745 385',
        'M 300 325 Q 500 285 700 325',
        'M 500 190 L 545 208 L 535 268 L 500 292 L 465 268 L 455 208 Z',
        circlePath(500, 248, 14, 12),
        circlePath(482, 226, 7, 8),
        circlePath(500, 218, 7, 8),
        circlePath(518, 226, 7, 8),
        // Floppy ear separation lines
        'M 300 410 Q 325 535 300 635',
        'M 700 410 Q 675 535 700 635',
        // Big expressive cartoon eyes & smile
        circlePath(410, 505, 38, 20),
        circlePath(590, 505, 38, 20),
        circlePath(410, 505, 18, 14),
        circlePath(590, 505, 18, 14),
        circlePath(401, 495, 7, 10),
        circlePath(581, 495, 7, 10),
        ellipsePath(500, 585, 46, 30, 18),
        'M 500 615 L 500 660 M 415 655 Q 460 715 500 660 Q 540 715 585 655',
        'M 470 688 C 470 740 530 740 530 688',
        // Rescue collar & shield tag
        'M 375 805 Q 500 845 625 805 L 615 848 Q 500 885 385 848 Z',
        'M 472 848 L 528 848 L 522 900 L 500 918 L 478 900 Z',
      ],
    },
    {
      id: 'kids-bluey-pup',
      ageGroup: 'kids',
      titleEn: 'Blue Heeler Pup (Bluey Style)',
      titleFa: 'توله‌سگ آبی (بلویی)',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 295 360 L 245 120 L 425 275 L 575 275 L 755 120 L 705 360 L 715 705 C 715 805 635 855 500 855 C 365 855 285 805 285 705 Z',
      ],
      hintPaths: [
        ellipsePath(425, 495, 38, 52, 18),
        ellipsePath(575, 495, 38, 52, 18),
        ellipsePath(500, 585, 46, 30, 16),
      ],
      coloringPaths: [
        // Tall inner ear triangles
        'M 310 315 L 285 185 L 395 285 Z',
        'M 690 315 L 715 185 L 605 285 Z',
        // Classic playful forehead patches & brow
        'M 295 360 Q 385 400 445 350 L 445 275',
        'M 705 360 Q 615 400 555 350 L 555 275',
        'M 455 340 L 545 340 L 545 415 L 455 415 Z',
        // Eyebrows
        'M 378 415 Q 425 385 468 415',
        'M 532 415 Q 575 385 622 415',
        // Tall oval cartoon eyes
        ellipsePath(425, 495, 44, 58, 22),
        ellipsePath(575, 495, 44, 58, 22),
        ellipsePath(432, 505, 18, 24, 14),
        ellipsePath(568, 505, 18, 24, 14),
        // Rectangular playful snout outline + big smile
        'M 285 570 C 285 540 715 540 715 570 C 715 735 635 765 500 765 C 365 765 285 735 285 570 Z',
        ellipsePath(500, 588, 50, 32, 18),
        'M 385 660 Q 500 750 615 660',
        'M 412 678 Q 500 710 588 678',
      ],
    },
    {
      id: 'kids-spider-hero',
      ageGroup: 'kids',
      titleEn: 'Web Hero Mask (Spiderman Style)',
      titleFa: 'ماسک اسپایدرمن',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 14,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 115 C 675 115 790 250 790 455 C 790 660 665 865 500 885 C 335 865 210 660 210 455 C 210 250 325 115 500 115 Z',
      ],
      hintPaths: [
        'M 275 435 Q 375 405 465 510 Q 385 595 295 540 Z',
        'M 725 435 Q 625 405 535 510 Q 615 595 705 540 Z',
      ],
      coloringPaths: [
        // Bold expressive superhero eye lenses with outer frame
        'M 262 422 Q 378 390 478 512 Q 388 614 282 552 Z',
        'M 290 448 Q 372 422 452 510 Q 382 580 308 532 Z',
        'M 738 422 Q 622 390 522 512 Q 612 614 718 552 Z',
        'M 710 448 Q 628 422 548 510 Q 618 580 692 532 Z',
        // Radiating web spokes from nose center (500, 520)
        'M 500 520 L 500 115 M 500 520 L 500 885 M 500 520 L 210 455 M 500 520 L 790 455',
        'M 500 520 L 295 210 M 500 520 L 705 210 M 500 520 L 280 715 M 500 520 L 720 715',
        // Concentric curved web arcs
        'M 340 245 Q 420 270 500 245 Q 580 270 660 245',
        'M 255 340 Q 380 375 500 340 Q 620 375 745 340',
        'M 290 665 Q 400 635 500 665 Q 600 635 710 665',
        'M 365 775 Q 435 745 500 775 Q 565 745 635 775',
      ],
    },
    {
      id: 'kids-magic-mouse',
      ageGroup: 'kids',
      titleEn: 'Magic Cartoon Mouse (Disney Style)',
      titleFa: 'موش کارتونی شاد (دیزنی)',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 335 335 C 335 165 110 135 110 295 C 110 435 235 455 295 435 C 245 520 250 675 335 765 C 405 835 595 835 665 765 C 750 675 755 520 705 435 C 765 455 890 435 890 295 C 890 135 665 165 665 335 C 605 290 395 290 335 335 Z',
      ],
      hintPaths: [
        ellipsePath(435, 515, 26, 48, 16),
        ellipsePath(565, 515, 26, 48, 16),
        ellipsePath(500, 615, 38, 24, 16),
      ],
      coloringPaths: [
        // Classic curved face mask outline
        'M 500 415 C 435 355 345 420 355 545 C 305 565 295 665 365 730 C 420 785 580 785 635 730 C 705 665 695 565 645 545 C 655 420 565 355 500 415 Z',
        // Eyes + cute nose + big happy grin
        ellipsePath(440, 515, 28, 52, 20),
        ellipsePath(560, 515, 28, 52, 20),
        ellipsePath(445, 530, 13, 22, 14),
        ellipsePath(555, 530, 13, 22, 14),
        ellipsePath(500, 615, 42, 26, 18),
        'M 378 655 Q 500 755 622 655',
        'M 365 645 Q 382 655 385 675 M 635 645 Q 618 655 615 675',
        // Cute bowtie/buttons accent beneath chin
        'M 500 845 L 430 810 L 430 880 Z M 500 845 L 570 810 L 570 880 Z',
        circlePath(500, 845, 18, 14),
      ],
    },
    {
      id: 'kids-disney-castle',
      ageGroup: 'kids',
      titleEn: 'Storybook Magic Castle',
      titleFa: 'قلعه رویایی دیزنی',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 105 L 560 285 L 560 445 L 650 445 L 705 265 L 760 445 L 820 445 L 820 855 L 180 855 L 180 445 L 240 445 L 295 265 L 350 445 L 440 445 L 440 285 Z',
      ],
      hintPaths: [
        'M 425 855 L 425 655 Q 500 565 575 655 L 575 855',
        'M 500 105 L 500 55',
      ],
      coloringPaths: [
        // Flags atop spires
        'M 500 105 L 500 55 L 565 72 L 500 90',
        'M 295 265 L 295 218 L 350 232 L 295 246',
        'M 705 265 L 705 218 L 760 232 L 705 246',
        // Battlements & balconies
        'M 440 285 L 560 285 M 240 445 L 350 445 M 650 445 L 760 445',
        'M 180 515 L 820 515',
        // Grand archway gate + side windows
        'M 422 855 L 422 650 Q 500 555 578 650 L 578 855',
        'M 500 595 L 500 855 M 422 720 L 578 720',
        'M 472 340 L 528 340 L 528 415 L 472 415 Z',
        circlePath(295, 585, 28, 16),
        circlePath(705, 585, 28, 16),
        'M 265 695 L 325 695 L 325 780 L 265 780 Z',
        'M 675 695 L 735 695 L 735 780 L 675 780 Z',
        // Sparkling fairy stars
        polyPath(starPoints(175, 195, 36, 15, 5)),
        polyPath(starPoints(835, 175, 32, 13, 5)),
        'M 110 855 L 890 855',
      ],
    },
    {
      id: 'kids-ice-princess',
      ageGroup: 'kids',
      titleEn: 'Snow Princess (Frozen Style)',
      titleFa: 'پرنسس برفی',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 135 L 545 205 L 615 170 L 605 265 C 685 320 715 445 675 565 L 755 855 L 245 855 L 325 565 C 285 445 315 320 395 265 L 385 170 L 455 205 Z',
      ],
      hintPaths: [
        circlePath(445, 405, 18, 14),
        circlePath(555, 405, 18, 14),
        'M 455 475 Q 500 515 545 475',
      ],
      coloringPaths: [
        // Sparkling tiara & jewel
        'M 395 265 Q 500 225 605 265',
        polyPath([[500, 175], [520, 215], [500, 240], [480, 215]]),
        // Expressive eyes, smile & wavy hair
        circlePath(445, 405, 24, 16),
        circlePath(555, 405, 24, 16),
        circlePath(440, 398, 9, 10),
        circlePath(550, 398, 9, 10),
        'M 450 472 Q 500 518 550 472',
        'M 335 395 C 405 330 455 315 500 315 C 545 315 595 330 665 395',
        // Side braid flowing down shoulder
        'M 365 555 Q 325 625 365 690 Q 395 745 355 795',
        // Snowflake emblem on dress
        'M 355 625 Q 500 585 645 625',
        'M 500 665 L 500 815 M 440 740 L 560 740 M 458 698 L 542 782 M 542 698 L 458 782',
        circlePath(195, 315, 22, 12),
        circlePath(805, 295, 18, 12),
      ],
    },
    {
      id: 'kids-mermaid',
      ageGroup: 'kids',
      titleEn: 'Little Mermaid',
      titleFa: 'پری دریایی کوچولو',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 120 C 615 120 675 215 645 320 C 685 375 665 470 595 510 C 615 605 585 695 555 755 L 705 805 L 595 880 L 500 810 L 405 880 L 295 805 L 445 755 C 415 695 385 605 405 510 C 335 470 315 375 355 320 C 325 215 385 120 500 120 Z',
      ],
      hintPaths: [
        circlePath(445, 295, 18, 14),
        circlePath(555, 295, 18, 14),
        'M 460 355 Q 500 392 540 355',
      ],
      coloringPaths: [
        // Smiling face, hair sweep & seashell top
        circlePath(445, 295, 22, 16),
        circlePath(555, 295, 22, 16),
        circlePath(440, 288, 8, 10),
        circlePath(550, 288, 8, 10),
        'M 460 352 Q 500 395 540 352',
        'M 365 255 Q 455 175 635 255',
        circlePath(445, 485, 36, 16),
        circlePath(555, 485, 36, 16),
        'M 405 545 Q 500 575 595 545',
        // Shimmering tail scales
        'M 435 615 Q 468 645 500 615 Q 532 645 565 615',
        'M 442 675 Q 471 705 500 675 Q 529 705 558 675',
        'M 450 730 Q 475 758 500 730 Q 525 758 550 730',
        // Floating ocean bubbles
        circlePath(225, 345, 26, 16),
        circlePath(185, 255, 16, 12),
        circlePath(785, 395, 30, 16),
        circlePath(825, 295, 18, 12),
      ],
    },
    {
      id: 'kids-lion-cub',
      ageGroup: 'kids',
      titleEn: 'Baby Lion Cub',
      titleFa: 'شیر کوچولو',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 135 C 605 110 705 175 715 265 C 825 275 885 395 825 495 C 875 605 805 735 695 745 C 665 845 565 875 500 845 C 435 875 335 845 305 745 C 195 735 125 605 175 495 C 115 395 175 275 285 265 C 295 175 395 110 500 135 Z',
      ],
      hintPaths: [
        circlePath(425, 465, 22, 16),
        circlePath(575, 465, 22, 16),
        ellipsePath(500, 555, 36, 24, 14),
      ],
      coloringPaths: [
        // Round cub face inside fluffy mane
        circlePath(500, 505, 195, 36),
        circlePath(335, 325, 58, 20),
        circlePath(665, 325, 58, 20),
        circlePath(335, 325, 28, 14),
        circlePath(665, 325, 28, 14),
        // Expressive eyes, nose, whiskers
        circlePath(425, 465, 28, 18),
        circlePath(575, 465, 28, 18),
        circlePath(417, 457, 9, 10),
        circlePath(567, 457, 9, 10),
        ellipsePath(500, 555, 40, 26, 16),
        'M 500 581 L 500 622 M 435 618 Q 468 655 500 622 Q 532 655 565 618',
        'M 345 555 L 255 538 M 345 582 L 258 595 M 655 555 L 745 538 M 655 582 L 742 595',
      ],
    },
    {
      id: 'kids-rescue-truck',
      ageGroup: 'kids',
      titleEn: 'Rescue Fire Truck',
      titleFa: 'ماشین آتش‌نشانی',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 125 715 L 125 405 L 615 405 L 615 315 L 765 315 L 875 475 L 875 715 Z',
      ],
      hintPaths: [
        circlePath(295, 715, 78, 22),
        circlePath(705, 715, 78, 22),
      ],
      coloringPaths: [
        // Big wheels
        circlePath(295, 715, 84, 24),
        circlePath(295, 715, 42, 18),
        circlePath(705, 715, 84, 24),
        circlePath(705, 715, 42, 18),
        // Cab window & flashing siren light
        'M 640 355 L 748 355 L 832 475 L 640 475 Z',
        'M 645 315 L 645 270 Q 675 245 705 270 L 705 315',
        // Roof ladder with rungs
        'M 165 365 L 575 365 L 575 315 L 165 315 Z',
        'M 225 315 L 225 365 M 295 315 L 295 365 M 365 315 L 365 365 M 435 315 L 435 365 M 505 315 L 505 365',
        // Stripe & rescue badge
        'M 125 565 L 875 565',
        circlePath(425, 515, 36, 16),
        'M 100 800 L 900 800',
      ],
    },
    {
      id: 'kids-super-cape',
      ageGroup: 'kids',
      titleEn: 'Little Superhero',
      titleFa: 'ابرقهرمان کوچولو',
      categoryEn: 'Cartoon Heroes',
      categoryFa: 'شخصیت‌های کارتونی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 135 C 625 135 675 245 655 365 L 815 475 L 775 845 L 225 845 L 185 475 L 345 365 C 325 245 375 135 500 135 Z',
      ],
      hintPaths: [
        circlePath(435, 295, 20, 14),
        circlePath(565, 295, 20, 14),
        'M 455 365 Q 500 405 545 365',
      ],
      coloringPaths: [
        // Hero eye mask
        'M 355 265 Q 500 245 645 265 L 635 335 Q 565 315 500 335 Q 435 315 365 335 Z',
        circlePath(435, 295, 22, 16),
        circlePath(565, 295, 22, 16),
        'M 450 365 Q 500 408 550 365',
        // Cape collar & flowing shoulders
        'M 355 435 Q 500 475 645 435',
        'M 345 435 L 305 845 M 655 435 L 695 845',
        // Big star emblem on chest
        polyPath(starPoints(500, 625, 115, 50, 5)),
        circlePath(500, 625, 42, 16),
      ],
    },
    {
      id: 'kids-bear',
      ageGroup: 'kids',
      titleEn: 'Teddy Bear',
      titleFa: 'خرس کوچولو',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 365 265 C 330 140 165 155 180 295 C 188 365 232 405 260 418 C 205 495 200 620 265 715 C 330 805 425 835 500 835 C 575 835 670 805 735 715 C 800 620 795 495 740 418 C 768 405 812 365 820 295 C 835 155 670 140 635 265 C 595 245 405 245 365 265 Z',
      ],
      hintPaths: [
        circlePath(410, 495, 22, 16),
        circlePath(590, 495, 22, 16),
        ellipsePath(500, 615, 118, 86, 24),
        ellipsePath(500, 580, 34, 24, 16),
      ],
      coloringPaths: [
        circlePath(275, 285, 58, 22),
        circlePath(725, 285, 58, 22),
        circlePath(410, 495, 28, 18),
        circlePath(590, 495, 28, 18),
        circlePath(402, 487, 9, 12),
        circlePath(582, 487, 9, 12),
        ellipsePath(500, 622, 126, 92, 28),
        ellipsePath(500, 582, 38, 26, 18),
        'M 500 608 L 500 648 M 445 645 Q 472 680 500 648 Q 528 680 555 645',
        circlePath(330, 585, 26, 14),
        circlePath(670, 585, 26, 14),
        'M 500 845 L 405 805 L 405 895 Z M 500 845 L 595 805 L 595 895 Z',
        circlePath(500, 845, 24, 16),
      ],
    },
    {
      id: 'kids-heart',
      ageGroup: 'kids',
      titleEn: 'Smiling Heart',
      titleFa: 'قلب خندان',
      categoryEn: 'Shapes',
      categoryFa: 'شکل‌ها',
      defaultDots: 12,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 315 C 445 180 185 170 165 395 C 145 585 335 725 500 855 C 665 725 855 585 835 395 C 815 170 555 180 500 315 Z',
      ],
      hintPaths: [
        circlePath(385, 465, 24, 16),
        circlePath(615, 465, 24, 16),
        'M 425 565 Q 500 635 575 565',
      ],
      coloringPaths: [
        'M 500 365 C 460 265 255 260 240 420 C 228 555 370 675 500 775 C 630 675 772 555 760 420 C 745 260 540 265 500 365 Z',
        circlePath(385, 465, 30, 18),
        circlePath(615, 465, 30, 18),
        circlePath(376, 456, 10, 12),
        circlePath(606, 456, 10, 12),
        'M 425 560 Q 500 635 575 560',
        circlePath(315, 535, 26, 16),
        circlePath(685, 535, 26, 16),
        'M 195 215 C 180 180 120 185 125 230 C 130 265 195 295 195 295 C 195 295 260 265 265 230 C 270 185 210 180 195 215 Z',
        'M 805 215 C 790 180 730 185 735 230 C 740 265 805 295 805 295 C 805 295 870 265 875 230 C 880 185 820 180 805 215 Z',
      ],
    },
    {
      id: 'kids-puppy',
      ageGroup: 'kids',
      titleEn: 'Happy Puppy',
      titleFa: 'سگ مهربان',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 185 C 400 185 335 230 305 295 C 215 295 140 385 145 535 C 150 645 225 695 280 650 C 310 765 395 815 500 815 C 605 815 690 765 720 650 C 775 695 850 645 855 535 C 860 385 785 295 695 295 C 665 230 600 185 500 185 Z',
      ],
      hintPaths: [
        circlePath(410, 445, 24, 16),
        circlePath(590, 445, 24, 16),
        ellipsePath(500, 545, 44, 30, 16),
      ],
      coloringPaths: [
        'M 305 295 C 320 400 305 545 280 650',
        'M 695 295 C 680 400 695 545 720 650',
        circlePath(410, 445, 32, 18),
        circlePath(590, 445, 32, 18),
        circlePath(402, 437, 10, 12),
        circlePath(582, 437, 10, 12),
        ellipsePath(500, 545, 48, 32, 20),
        ellipsePath(486, 535, 11, 7, 10),
        'M 500 577 L 500 618 M 425 615 Q 465 660 500 618 Q 535 660 575 615',
        'M 472 642 C 472 705 528 705 528 642',
        'M 500 646 L 500 676',
        'M 378 380 Q 410 356 442 380 M 558 380 Q 590 356 622 380',
        'M 365 805 Q 500 845 635 805 L 620 845 Q 500 880 380 845 Z',
        circlePath(500, 880, 26, 16),
      ],
    },
    {
      id: 'kids-star',
      ageGroup: 'kids',
      titleEn: 'Bright Star',
      titleFa: 'ستاره درخشان',
      categoryEn: 'Space',
      categoryFa: 'فضا',
      defaultDots: 10,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [polyPath(starPts)],
      hintPaths: [
        circlePath(440, 470, 16, 16),
        circlePath(560, 470, 16, 16),
        'M 455 545 Q 500 585 545 545',
      ],
      coloringPaths: [
        polyPath(starPoints(500, 500, 215, 118, 5)),
        circlePath(452, 478, 17, 16),
        circlePath(548, 478, 17, 16),
        circlePath(446, 472, 5, 10),
        circlePath(542, 472, 5, 10),
        'M 465 535 Q 500 572 535 535',
        circlePath(425, 518, 11, 12),
        circlePath(575, 518, 11, 12),
      ],
    },
    {
      id: 'kids-rocket',
      ageGroup: 'kids',
      titleEn: 'Moon Rocket',
      titleFa: 'موشک فضایی',
      categoryEn: 'Space',
      categoryFa: 'فضا',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 115 L 620 310 L 620 620 L 755 755 L 615 735 L 590 790 L 500 880 L 410 790 L 385 735 L 245 755 L 380 620 L 380 310 Z',
      ],
      hintPaths: [
        circlePath(500, 435, 62, 22),
        'M 390 310 L 610 310',
      ],
      coloringPaths: [
        circlePath(500, 435, 72, 26),
        circlePath(500, 435, 50, 24),
        'M 380 305 Q 500 335 620 305',
        'M 380 610 Q 500 635 620 610',
        'M 465 620 L 465 735 L 535 735 L 535 620',
        'M 435 790 Q 500 845 565 790',
        polyPath(starPoints(220, 220, 45, 20, 5)),
        polyPath(starPoints(800, 290, 38, 16, 5)),
        circlePath(790, 180, 14, 12),
        circlePath(210, 440, 12, 12),
      ],
    },
    {
      id: 'kids-house',
      ageGroup: 'kids',
      titleEn: 'Cozy House',
      titleFa: 'خانه دنج',
      categoryEn: 'Home',
      categoryFa: 'خانه',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 160 L 840 435 L 765 435 L 765 820 L 235 820 L 235 435 L 160 435 L 315 310 L 315 190 L 410 190 L 410 233 Z',
      ],
      hintPaths: [
        'M 435 820 L 435 620 L 565 620 L 565 820',
        circlePath(538, 725, 10, 12),
      ],
      coloringPaths: [
        'M 235 435 L 765 435',
        'M 435 820 L 435 615 L 565 615 L 565 820',
        circlePath(538, 725, 11, 12),
        'M 290 520 L 395 520 L 395 630 L 290 630 Z',
        'M 342 520 L 342 630 M 290 575 L 395 575',
        'M 605 520 L 710 520 L 710 630 L 605 630 Z',
        'M 657 520 L 657 630 M 605 575 L 710 575',
        circlePath(500, 340, 44, 20),
        'M 456 340 L 544 340 M 500 296 L 500 384',
        'M 340 160 C 315 120 355 95 385 110 C 405 85 450 95 445 130',
        'M 120 820 L 880 820',
      ],
    },
    {
      id: 'kids-butterfly',
      ageGroup: 'kids',
      titleEn: 'Garden Butterfly',
      titleFa: 'پروانه باغچه',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 24,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 300 C 560 155 835 160 855 340 C 865 450 750 515 655 535 C 765 565 815 685 735 775 C 660 850 545 770 500 660 C 455 770 340 850 265 775 C 185 685 235 565 345 535 C 250 515 135 450 145 340 C 165 160 440 155 500 300 Z',
      ],
      hintPaths: [
        ellipsePath(500, 495, 36, 175, 22),
        'M 478 330 Q 430 220 390 195',
        'M 522 330 Q 570 220 610 195',
      ],
      coloringPaths: [
        ellipsePath(500, 495, 38, 180, 24),
        circlePath(500, 290, 34, 18),
        'M 478 265 Q 430 185 385 165',
        'M 522 265 Q 570 185 615 165',
        circlePath(385, 165, 14, 12),
        circlePath(615, 165, 14, 12),
        circlePath(310, 355, 78, 24),
        circlePath(690, 355, 78, 24),
        circlePath(310, 355, 38, 18),
        circlePath(690, 355, 38, 18),
        circlePath(325, 655, 58, 20),
        circlePath(675, 655, 58, 20),
        'M 465 435 L 535 435 M 464 495 L 536 495 M 466 555 L 534 555',
      ],
    },
    {
      id: 'kids-cat',
      ageGroup: 'kids',
      titleEn: 'Friendly Cat',
      titleFa: 'گربه مهربان',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 20,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 285 390 L 245 160 L 420 275 Q 500 250 580 275 L 755 160 L 715 390 C 815 470 825 655 725 750 C 645 825 355 825 275 750 C 175 655 185 470 285 390 Z',
      ],
      hintPaths: [
        circlePath(410, 500, 22, 16),
        circlePath(590, 500, 22, 16),
        'M 480 570 L 520 570 L 500 595 Z',
      ],
      coloringPaths: [
        'M 300 345 L 280 220 L 390 295 Z',
        'M 700 345 L 720 220 L 610 295 Z',
        circlePath(410, 500, 32, 20),
        circlePath(590, 500, 32, 20),
        circlePath(410, 500, 14, 14),
        circlePath(590, 500, 14, 14),
        'M 475 568 L 525 568 L 500 598 Z',
        'M 500 598 Q 460 650 420 620 M 500 598 Q 540 650 580 620',
        'M 320 555 L 145 530 M 320 585 L 140 600 M 330 615 L 165 660',
        'M 680 555 L 855 530 M 680 585 L 860 600 M 670 615 L 835 660',
        'M 500 265 L 500 365 M 445 275 L 458 345 M 555 275 L 542 345',
      ],
    },
    {
      id: 'kids-sailboat',
      ageGroup: 'kids',
      titleEn: 'Sailboat',
      titleFa: 'قایق بادبانی',
      categoryEn: 'Vehicles',
      categoryFa: 'وسایل نقلیه',
      defaultDots: 15,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 495 140 L 800 590 L 535 590 L 535 645 L 855 645 L 740 815 L 260 815 L 145 645 L 465 645 L 465 590 L 235 590 L 495 215 Z',
      ],
      hintPaths: [
        'M 500 140 L 500 645',
        circlePath(360, 725, 22, 16),
        circlePath(500, 725, 22, 16),
        circlePath(640, 725, 22, 16),
      ],
      coloringPaths: [
        'M 500 140 L 500 645',
        'M 500 140 L 420 175 L 500 210 Z',
        'M 215 690 Q 500 715 785 690',
        circlePath(360, 745, 26, 18),
        circlePath(500, 745, 26, 18),
        circlePath(640, 745, 26, 18),
        'M 105 835 Q 190 795 275 835 Q 360 875 445 835 Q 530 795 615 835 Q 700 875 785 835 Q 840 810 895 835',
        'M 135 885 Q 240 855 345 885 Q 450 915 555 885 Q 660 855 765 885 Q 830 905 880 885',
        'M 535 530 L 758 530 M 535 455 L 705 455 M 535 380 L 655 380',
        circlePath(215, 235, 65, 24),
      ],
    },
    {
      id: 'kids-fish',
      ageGroup: 'kids',
      titleEn: 'Happy Fish',
      titleFa: 'ماهی شاد',
      categoryEn: 'Ocean',
      categoryFa: 'دریا',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 145 500 C 235 315 445 255 645 365 L 855 245 L 800 500 L 855 755 L 645 635 C 445 745 235 685 145 500 Z',
      ],
      hintPaths: [
        circlePath(305, 455, 24, 18),
        'M 170 535 Q 225 565 265 540',
      ],
      coloringPaths: [
        circlePath(305, 455, 34, 20),
        circlePath(297, 448, 13, 14),
        'M 172 535 Q 220 570 268 542',
        'M 390 355 Q 345 500 390 645',
        'M 465 365 Q 525 435 465 500 Q 525 565 465 635',
        'M 545 385 Q 605 445 545 500 Q 605 555 545 615',
        'M 380 315 L 490 225 L 575 328',
        'M 420 680 L 500 765 L 560 675',
        circlePath(135, 355, 22, 16),
        circlePath(185, 275, 32, 18),
        circlePath(120, 215, 16, 14),
        'M 680 415 L 820 350 M 685 500 L 790 500 M 680 585 L 820 650',
      ],
    },
    {
      id: 'kids-apple',
      ageGroup: 'kids',
      titleEn: 'Orchard Apple',
      titleFa: 'سیب باغ',
      categoryEn: 'Nature',
      categoryFa: 'طبیعت',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 310 C 595 225 785 280 790 485 C 795 695 650 855 545 835 Q 500 818 455 835 C 350 855 205 695 210 485 C 215 280 405 225 500 310 Z',
      ],
      hintPaths: [
        'M 500 310 Q 515 190 570 155',
        'M 518 245 Q 615 140 715 185 Q 635 285 518 245 Z',
      ],
      coloringPaths: [
        'M 490 310 Q 500 185 565 145 L 590 165 Q 530 215 515 310',
        'M 522 248 Q 625 130 740 185 Q 655 295 522 248 Z',
        'M 525 246 Q 635 215 718 195',
        'M 290 440 Q 285 555 325 650',
        circlePath(425, 515, 18, 16),
        circlePath(575, 515, 18, 16),
        'M 450 585 Q 500 630 550 585',
        circlePath(370, 560, 18, 14),
        circlePath(630, 560, 18, 14),
        'M 455 330 Q 500 360 545 330',
      ],
    },
    {
      id: 'kids-ice-cream',
      ageGroup: 'kids',
      titleEn: 'Ice Cream Cone',
      titleFa: 'بستنی قیفی',
      categoryEn: 'Treats',
      categoryFa: 'خوراکی',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 315 525 C 245 505 245 390 335 370 C 335 235 450 155 545 190 C 640 210 675 305 665 370 C 755 390 755 505 685 525 L 500 880 Z',
      ],
      hintPaths: [
        'M 315 525 L 685 525',
        circlePath(500, 155, 42, 18),
      ],
      coloringPaths: [
        circlePath(500, 152, 46, 20),
        'M 520 112 Q 565 75 600 95',
        'M 315 525 Q 410 560 500 525 Q 590 560 685 525',
        'M 352 595 L 648 595 M 388 665 L 612 665 M 425 735 L 575 735 M 462 805 L 538 805',
        'M 390 530 L 560 765 M 480 535 L 610 675 M 610 530 L 440 765 M 520 535 L 390 675',
        ellipsePath(425, 295, 16, 7, 10),
        ellipsePath(585, 315, 16, 7, 10),
        ellipsePath(485, 390, 16, 7, 10),
        ellipsePath(395, 445, 16, 7, 10),
        ellipsePath(590, 440, 16, 7, 10),
      ],
    },
    {
      id: 'kids-car',
      ageGroup: 'kids',
      titleEn: 'Little Car',
      titleFa: 'ماشین کوچک',
      categoryEn: 'Vehicles',
      categoryFa: 'وسایل نقلیه',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 135 675 L 135 520 L 280 485 L 365 320 L 675 320 L 760 485 L 875 525 L 875 675 Z',
      ],
      hintPaths: [
        circlePath(305, 675, 76, 22),
        circlePath(695, 675, 76, 22),
      ],
      coloringPaths: [
        circlePath(305, 675, 84, 26),
        circlePath(305, 675, 42, 18),
        circlePath(695, 675, 84, 26),
        circlePath(695, 675, 42, 18),
        'M 325 480 L 388 355 L 515 355 L 515 480 Z',
        'M 545 480 L 545 355 L 650 355 L 725 480 Z',
        'M 515 510 L 515 655',
        'M 455 545 L 495 545 M 555 545 L 595 545',
        'M 835 545 L 875 545 L 875 595 L 835 595 Z',
        'M 135 545 L 170 545 L 170 595 L 135 595 Z',
        'M 100 760 L 900 760',
      ],
    },
    {
      id: 'kids-dinosaur',
      ageGroup: 'kids',
      titleEn: 'Friendly Dino',
      titleFa: 'دایناسور دوست‌داشتنی',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 24,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 120 715 L 335 615 C 360 475 480 410 605 425 L 655 245 C 660 150 765 130 825 190 C 865 230 835 305 745 305 L 705 460 C 760 555 725 715 660 765 L 660 850 L 575 850 L 575 760 L 455 760 L 455 850 L 370 850 L 370 735 Z',
      ],
      hintPaths: [
        circlePath(745, 215, 16, 14),
        'M 755 268 Q 795 276 820 258',
      ],
      coloringPaths: [
        circlePath(745, 215, 20, 16),
        circlePath(751, 212, 7, 10),
        'M 750 268 Q 795 280 825 256',
        'M 420 455 L 445 395 L 485 432',
        'M 505 425 L 545 375 L 575 422',
        'M 345 520 L 355 462 L 405 478',
        'M 255 605 L 250 555 L 305 572',
        circlePath(530, 560, 28, 16),
        circlePath(620, 615, 22, 16),
        circlePath(455, 625, 20, 14),
        circlePath(625, 510, 18, 14),
        'M 420 715 Q 525 695 625 720',
        'M 100 850 L 900 850',
      ],
    },
    {
      id: 'kids-whale',
      ageGroup: 'kids',
      titleEn: 'Blue Whale',
      titleFa: 'نهنگ آبی',
      categoryEn: 'Ocean',
      categoryFa: 'دریا',
      defaultDots: 20,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 145 605 C 145 395 365 320 555 415 C 655 465 715 510 755 415 L 865 340 L 820 485 L 885 560 L 755 555 C 715 695 575 765 385 765 C 225 765 145 705 145 605 Z',
      ],
      hintPaths: [
        circlePath(295, 565, 20, 16),
        'M 170 655 Q 245 690 325 650',
      ],
      coloringPaths: [
        circlePath(295, 565, 26, 18),
        circlePath(290, 560, 10, 12),
        'M 168 655 Q 250 695 335 648',
        'M 365 760 C 395 680 485 650 585 650',
        'M 405 705 L 405 758 M 465 678 L 465 755 M 525 662 L 525 740',
        'M 425 365 Q 375 235 285 255 M 425 365 Q 425 215 475 210 M 425 365 Q 485 245 555 270',
        'M 105 825 Q 200 790 295 825 Q 390 860 485 825 Q 580 790 675 825 Q 770 860 865 825',
        circlePath(225, 215, 16, 12),
        circlePath(585, 225, 14, 12),
      ],
    },
    {
      id: 'kids-crown',
      ageGroup: 'kids',
      titleEn: 'Royal Crown',
      titleFa: 'تاج پادشاهی',
      categoryEn: 'Shapes',
      categoryFa: 'شکل‌ها',
      defaultDots: 12,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [polyPath(crownPts)],
      hintPaths: [
        circlePath(120, 330, 32, 16),
        circlePath(380, 230, 32, 16),
        circlePath(620, 230, 32, 16),
        circlePath(880, 330, 32, 16),
      ],
      coloringPaths: [
        circlePath(120, 330, 38, 18),
        circlePath(380, 230, 38, 18),
        circlePath(620, 230, 38, 18),
        circlePath(880, 330, 38, 18),
        'M 155 645 L 845 645',
        circlePath(295, 585, 34, 18),
        circlePath(500, 565, 44, 20),
        circlePath(705, 585, 34, 18),
        'M 500 500 L 545 565 L 500 630 L 455 565 Z',
      ],
    },
    {
      id: 'kids-sun',
      ageGroup: 'kids',
      titleEn: 'Smiling Sun',
      titleFa: 'خورشید خندان',
      categoryEn: 'Nature',
      categoryFa: 'طبیعت',
      defaultDots: 24,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [polyPath(sunPts)],
      hintPaths: [
        circlePath(425, 465, 22, 16),
        circlePath(575, 465, 22, 16),
        'M 425 560 Q 500 635 575 560',
      ],
      coloringPaths: [
        circlePath(500, 500, 215, 36),
        circlePath(425, 465, 26, 18),
        circlePath(575, 465, 26, 18),
        circlePath(417, 456, 8, 10),
        circlePath(567, 456, 8, 10),
        'M 420 555 Q 500 645 580 555',
        circlePath(365, 535, 26, 16),
        circlePath(635, 535, 26, 16),
      ],
    },
    {
      id: 'kids-mushroom',
      ageGroup: 'kids',
      titleEn: 'Forest Mushroom',
      titleFa: 'قارچ جنگلی',
      categoryEn: 'Nature',
      categoryFa: 'طبیعت',
      defaultDots: 16,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 160 515 C 165 245 335 160 500 160 C 665 160 835 245 840 515 L 625 515 L 645 825 L 355 825 L 375 515 Z',
      ],
      hintPaths: [
        circlePath(345, 360, 48, 18),
        circlePath(620, 325, 56, 18),
        circlePath(505, 435, 40, 18),
      ],
      coloringPaths: [
        circlePath(345, 360, 52, 20),
        circlePath(625, 320, 62, 22),
        circlePath(490, 240, 36, 18),
        circlePath(515, 435, 42, 18),
        circlePath(250, 445, 30, 16),
        circlePath(735, 435, 34, 16),
        'M 375 515 Q 500 545 625 515',
        circlePath(445, 630, 16, 14),
        circlePath(555, 630, 16, 14),
        'M 465 685 Q 500 720 535 685',
        'M 140 825 Q 250 785 355 825 M 645 825 Q 750 785 860 825',
      ],
    },
    {
      id: 'kids-cupcake',
      ageGroup: 'kids',
      titleEn: 'Sweet Cupcake',
      titleFa: 'کاپ‌کیک شیرین',
      categoryEn: 'Treats',
      categoryFa: 'خوراکی',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 245 535 C 185 490 215 385 305 375 C 315 260 445 205 500 175 C 555 205 685 260 695 375 C 785 385 815 490 755 535 L 675 835 L 325 835 Z',
      ],
      hintPaths: [
        circlePath(500, 155, 42, 18),
        'M 245 535 Q 500 585 755 535',
      ],
      coloringPaths: [
        circlePath(500, 155, 48, 20),
        'M 520 112 Q 555 78 585 92',
        'M 245 535 Q 325 570 405 535 Q 500 570 595 535 Q 675 570 755 535',
        'M 330 550 L 385 835 M 415 545 L 442 835 M 500 560 L 500 835 M 585 545 L 558 835 M 670 550 L 615 835',
        ellipsePath(400, 360, 18, 8, 10),
        ellipsePath(585, 345, 18, 8, 10),
        ellipsePath(495, 435, 18, 8, 10),
        ellipsePath(335, 455, 18, 8, 10),
        ellipsePath(655, 450, 18, 8, 10),
        'M 305 375 Q 500 415 695 375',
      ],
    },
    {
      id: 'kids-turtle',
      ageGroup: 'kids',
      titleEn: 'Garden Turtle',
      titleFa: 'لاک‌پشت آرام',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 20,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 130 620 L 240 585 C 270 355 495 280 655 390 C 690 420 715 475 735 505 C 815 435 900 480 880 565 C 865 620 795 625 755 615 L 740 660 L 740 770 L 630 770 L 620 680 L 420 680 L 410 770 L 300 770 L 300 660 Z',
      ],
      hintPaths: [
        circlePath(825, 530, 14, 14),
        'M 240 585 L 755 615',
      ],
      coloringPaths: [
        circlePath(825, 530, 18, 16),
        circlePath(830, 526, 7, 10),
        'M 800 578 Q 830 595 865 572',
        'M 245 585 L 745 605',
        polyPath([[425, 435], [525, 405], [595, 470], [565, 555], [440, 555], [385, 495]]),
        'M 425 435 L 365 385 M 525 405 L 550 335 M 595 470 L 685 450 M 385 495 L 285 490 M 440 555 L 400 600 M 565 555 L 615 600',
        'M 100 770 L 900 770',
      ],
    },
    {
      id: 'kids-balloon',
      ageGroup: 'kids',
      titleEn: 'Hot Air Balloon',
      titleFa: 'بالن رنگارنگ',
      categoryEn: 'Travel',
      categoryFa: 'سفر',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 115 C 725 115 805 320 755 480 C 710 600 620 660 585 700 L 585 835 L 415 835 L 415 700 C 380 660 290 600 245 480 C 195 320 275 115 500 115 Z',
      ],
      hintPaths: [
        'M 415 700 L 585 700',
        'M 415 750 L 585 750',
      ],
      coloringPaths: [
        'M 415 700 L 585 700 M 415 745 L 585 745 M 415 790 L 585 790',
        'M 470 745 L 470 835 M 530 745 L 530 835',
        'M 500 115 C 400 280 400 500 455 700',
        'M 500 115 C 600 280 600 500 545 700',
        'M 500 115 C 295 260 295 500 420 700',
        'M 500 115 C 705 260 705 500 580 700',
        'M 235 415 Q 500 465 765 415',
        'M 265 510 Q 500 555 735 510',
        'M 120 290 C 120 250 185 250 190 280 C 230 275 245 320 205 330 L 125 330 Z',
        'M 790 650 C 790 615 845 615 855 640 C 890 638 900 680 865 690 L 795 690 Z',
      ],
    },
    {
      id: 'kids-umbrella',
      ageGroup: 'kids',
      titleEn: 'Rainy Day Umbrella',
      titleFa: 'چتر روز بارانی',
      categoryEn: 'Weather',
      categoryFa: 'آب‌وهوا',
      defaultDots: 18,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 155 C 745 155 865 340 865 535 Q 775 470 685 535 Q 592 470 520 535 L 520 760 C 520 855 390 855 390 760 L 430 760 C 430 805 480 805 480 760 L 480 535 Q 408 470 315 535 Q 225 470 135 535 C 135 340 255 155 500 155 Z',
      ],
      hintPaths: [
        'M 500 155 L 500 115',
        'M 500 155 Q 340 310 315 535',
        'M 500 155 Q 660 310 685 535',
      ],
      coloringPaths: [
        'M 500 155 L 500 110',
        'M 500 155 Q 335 310 315 535',
        'M 500 155 Q 665 310 685 535',
        'M 500 155 L 500 520',
        'M 215 620 Q 195 660 215 680 Q 235 660 215 620 Z',
        'M 315 700 Q 295 740 315 760 Q 335 740 315 700 Z',
        'M 705 620 Q 685 660 705 680 Q 725 660 705 620 Z',
        'M 805 680 Q 785 720 805 740 Q 825 720 805 680 Z',
        'M 625 745 Q 605 785 625 805 Q 645 785 625 745 Z',
      ],
    },
    {
      id: 'kids-penguin',
      ageGroup: 'kids',
      titleEn: 'Cute Penguin',
      titleFa: 'پنگوئن بامزه',
      categoryEn: 'Animals',
      categoryFa: 'حیوانات',
      defaultDots: 24,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [penguinOutline],
      hintPaths: [
        circlePath(445, 295, 18, 16),
        circlePath(555, 295, 18, 16),
        'M 465 340 L 535 340 L 500 390 Z',
      ],
      coloringPaths: [
        ellipsePath(500, 565, 138, 195, 32),
        circlePath(445, 295, 24, 18),
        circlePath(555, 295, 24, 18),
        circlePath(440, 288, 9, 12),
        circlePath(550, 288, 9, 12),
        'M 460 338 L 540 338 L 500 395 Z',
        'M 362 435 Q 500 475 638 435 L 625 485 Q 500 520 375 485 Z',
        'M 575 480 L 605 585 L 555 590 L 538 492',
        'M 310 865 L 690 865',
      ],
    },
  ];
}

function buildAdultsShapes(): DotShapeDefinition[] {
  // 1. Lotus Mandala (8-fold sacred symmetry)
  const lotusOuterPts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const base = -90 + i * 45;
    const p1 = polar(500, 500, 175, base - 22);
    const p2 = polar(500, 500, 315, base - 14);
    const pTip = polar(500, 500, 415, base);
    const p3 = polar(500, 500, 315, base + 14);
    lotusOuterPts.push(p1, p2, pTip, p3);
  }
  const lotusInnerPts: [number, number][] = [];
  for (let i = 0; i < 8; i++) {
    const base = -67.5 + i * 45;
    lotusInnerPts.push(polar(500, 500, 150, base - 18));
    lotusInnerPts.push(polar(500, 500, 275, base));
    lotusInnerPts.push(polar(500, 500, 150, base + 18));
  }

  // 2. Compass Rose (16-point mariner star)
  const compassOuter = starPoints(500, 500, 405, 115, 8);
  const compassMinor = starPoints(500, 500, 240, 88, 8, -67.5);

  // 3. Persian Toranj (Traditional symmetrical medallion)
  const toranjPts: [number, number][] = [];
  for (let i = 0; i < 4; i++) {
    const base = -90 + i * 90;
    const isVert = i % 2 === 0;
    const tipR = isVert ? 425 : 350;
    const shoulderR = isVert ? 275 : 245;
    toranjPts.push(polar(500, 500, 175, base - 38));
    toranjPts.push(polar(500, 500, shoulderR, base - 18));
    toranjPts.push(polar(500, 500, 310, base - 8));
    toranjPts.push(polar(500, 500, tipR, base));
    toranjPts.push(polar(500, 500, 310, base + 8));
    toranjPts.push(polar(500, 500, shoulderR, base + 18));
  }

  // 4. Geometric Low-Poly Wolf
  const wolfOutline =
    'M 500 845 L 405 790 L 345 695 L 250 615 L 220 500 L 295 395 L 250 185 L 390 275 L 500 260 L 610 275 L 750 185 L 705 395 L 780 500 L 750 615 L 655 695 L 595 790 Z';

  return [
    // === 8 FULL-PAGE COMPLEX PORTRAIT MYSTERY SCENES (840 x 1000) ===
    {
      id: 'adults-mystery-fox-forest',
      ageGroup: 'adults',
      titleEn: 'Woodland Fox & Pines',
      titleFa: 'روباه در جنگل کاج',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 250,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        // Outer portrait frame arch + pine hillside horizon
        'M 40 955 L 40 120 Q 420 25 800 120 L 800 955 Z',
        // Faceted woodland fox center silhouette
        'M 420 825 L 305 700 L 210 565 L 255 445 L 210 265 L 345 365 L 420 350 L 495 365 L 630 265 L 585 445 L 630 565 L 535 700 Z',
      ],
      hintPaths: [
        circlePath(420, 185, 48, 22),
      ],
      coloringPaths: [
        // Tall layered pine trees flanking left & right
        'M 40 820 L 145 520 L 250 820 M 80 650 L 145 450 L 210 650 M 95 510 L 145 360 L 195 510',
        'M 590 820 L 695 520 L 800 820 M 630 650 L 695 450 L 760 650 M 645 510 L 695 360 L 745 510',
        // Fox inner geometric facets
        'M 420 350 L 420 825',
        'M 210 265 L 325 495 L 420 350 L 515 495 L 630 265',
        'M 255 445 L 325 495 L 210 565 L 355 625 L 420 495 L 485 625 L 630 565 L 515 495 L 585 445',
        'M 355 625 L 420 715 L 485 625 M 305 700 L 420 715 L 535 700',
        'M 375 745 L 420 825 L 465 745 Z',
        // Moon + celestial starlight rays across upper sky
        circlePath(420, 185, 58, 28),
        'M 420 120 L 420 55 M 295 160 L 135 125 M 545 160 L 705 125 M 325 235 L 115 280 M 515 235 L 725 280',
        // Rolling meadow hills & river lines at bottom
        'M 40 865 Q 230 815 420 865 Q 610 915 800 865',
        'M 40 915 Q 240 875 420 915 Q 600 955 800 915',
      ],
    },
    {
      id: 'adults-mystery-owl-night',
      ageGroup: 'adults',
      titleEn: 'Starlight Owl & Arch',
      titleFa: 'جغد زیر آسمان پرستاره',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 255,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 40 960 L 40 420 C 40 165 215 35 420 35 C 625 35 800 165 800 420 L 800 960 Z',
        'M 420 265 C 485 265 540 295 570 335 L 625 275 L 605 395 C 655 460 665 575 630 685 C 595 775 540 835 420 845 C 300 835 245 775 210 685 C 175 575 185 460 235 395 L 215 275 L 270 335 C 300 295 355 265 420 265 Z',
      ],
      hintPaths: [
        circlePath(345, 430, 56, 22),
        circlePath(495, 430, 56, 22),
      ],
      coloringPaths: [
        // Double inner Gothic arch frame
        'M 88 920 L 88 425 C 88 205 240 85 420 85 C 600 85 752 205 752 425 L 752 920',
        // Branch perch stretching wall to wall
        'M 40 855 Q 240 825 420 855 Q 600 885 800 845',
        // Detailed owl face, wings, chest plumage
        circlePath(345, 430, 62, 24),
        circlePath(495, 430, 62, 24),
        circlePath(345, 430, 28, 16),
        circlePath(495, 430, 28, 16),
        'M 398 465 L 442 465 L 420 525 Z',
        'M 255 545 C 290 645 275 745 245 810',
        'M 585 545 C 550 645 565 745 595 810',
        'M 330 575 Q 375 615 420 575 Q 465 615 510 575',
        'M 315 645 Q 368 685 420 645 Q 472 685 525 645',
        'M 325 715 Q 372 755 420 715 Q 468 755 515 715',
        // Hanging stars & crescent sky fills
        polyPath(starPoints(190, 225, 42, 16, 8)),
        polyPath(starPoints(650, 225, 42, 16, 8)),
        polyPath(starPoints(420, 165, 36, 14, 6)),
        'M 135 560 Q 175 515 215 560 M 625 560 Q 665 515 705 560',
        'M 115 710 Q 165 660 205 715 M 635 715 Q 675 660 725 710',
      ],
    },
    {
      id: 'adults-mystery-galleon-sea',
      ageGroup: 'adults',
      titleEn: 'Galleon in Stormy Seas',
      titleFa: 'کشتی در امواج طوفانی',
      categoryEn: 'Voyages & Icons',
      categoryFa: 'سفر و اشیا',
      defaultDots: 260,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 38 40 L 802 40 L 802 960 L 38 960 Z',
        'M 420 115 L 555 245 C 515 270 515 320 560 345 L 620 345 C 580 410 585 470 625 515 L 760 605 L 665 685 L 635 775 L 205 775 L 145 640 L 280 640 L 280 570 L 210 570 C 250 510 250 445 210 390 L 295 390 C 335 330 335 265 295 235 Z',
      ],
      hintPaths: [
        'M 420 115 L 420 650',
      ],
      coloringPaths: [
        'M 420 115 L 420 650 M 290 235 L 290 640 M 550 245 L 550 640',
        // Sweeping sail billowing curves
        'M 300 260 Q 420 300 545 260',
        'M 255 390 Q 420 435 590 390',
        'M 225 515 Q 420 560 620 515',
        // Hull planks & portholes
        'M 165 680 L 665 680 M 185 725 L 645 725',
        circlePath(275, 702, 13, 10),
        circlePath(365, 702, 13, 10),
        circlePath(455, 702, 13, 10),
        circlePath(545, 702, 13, 10),
        // Radiant sun & cloud bands filling sky
        circlePath(665, 165, 58, 24),
        'M 38 195 Q 150 135 265 195',
        'M 645 260 Q 725 225 802 265',
        // Dramatic sweeping storm waves filling lower canvas
        'M 38 815 Q 165 760 295 815 Q 420 870 545 815 Q 675 760 802 815',
        'M 38 880 Q 175 830 315 880 Q 455 930 595 880 Q 700 840 802 880',
        'M 38 935 Q 230 895 420 935 Q 610 975 802 935',
      ],
    },
    {
      id: 'adults-mystery-persian-iwan',
      ageGroup: 'adults',
      titleEn: 'Persian Courtyard Arch',
      titleFa: 'ایوان و حوض ایرانی',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 265,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 40 40 L 800 40 L 800 960 L 40 960 Z',
        'M 135 725 L 135 375 C 135 215 275 110 420 80 C 565 110 705 215 705 375 L 705 725 Z',
      ],
      hintPaths: [
        'M 40 725 L 800 725',
      ],
      coloringPaths: [
        // Double pointed Persian iwan framing
        'M 185 725 L 185 385 C 185 255 300 165 420 135 C 540 165 655 255 655 385 L 655 725',
        // Hanging traditional lantern inside arch
        'M 420 135 L 420 290 M 385 340 L 420 290 L 455 340 L 440 425 L 400 425 Z',
        // Inner courtyard doorway & upper window grille
        'M 325 725 L 325 535 Q 420 445 515 535 L 515 725',
        'M 420 490 L 420 725 M 325 605 L 515 605',
        // Twin flanking cypress trees
        'M 85 725 C 58 615 70 495 85 435 C 100 495 112 615 85 725',
        'M 755 725 C 728 615 740 495 755 435 C 770 495 782 615 755 725',
        // Corner spandrel rosettes
        circlePath(135, 130, 48, 20),
        circlePath(705, 130, 48, 20),
        circlePath(135, 130, 20, 12),
        circlePath(705, 130, 20, 12),
        // Reflecting courtyard pool & tile steps
        'M 40 725 L 800 725',
        'M 215 770 L 625 770 L 705 920 L 135 920 Z',
        'M 255 795 L 585 795 L 645 895 L 195 895 Z',
        'M 340 845 Q 420 820 500 845 Q 420 870 340 845',
      ],
    },
    {
      id: 'adults-mystery-peacock-garden',
      ageGroup: 'adults',
      titleEn: 'Peacock in Botanical Frame',
      titleFa: 'طاووس در باغ گل',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 265,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 40 40 L 800 40 L 800 960 L 40 960 Z',
        arcPath(420, 520, 345, 185, 355, 32),
      ],
      hintPaths: [
        ellipsePath(420, 575, 58, 120, 22),
      ],
      coloringPaths: [
        ellipsePath(420, 575, 62, 125, 24),
        circlePath(420, 420, 40, 18),
        'M 408 432 L 432 432 L 420 458 Z',
        'M 420 380 L 398 330 M 420 380 L 420 320 M 420 380 L 442 330',
        // Sweeping fan feathers filling the upper arch
        ...Array.from({ length: 11 }, (_, i) => {
          const deg = 195 + i * 15;
          const [x1, y1] = polar(420, 520, 125, deg);
          const [x2, y2] = polar(420, 520, 330, deg);
          const [ex, ey] = polar(420, 520, 285, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(ex, ey, 22, 12)}`;
        }),
        // Botanical ground garden vines & blossoms filling lower frame
        'M 40 765 Q 230 705 420 765 Q 610 825 800 765',
        'M 130 960 Q 175 835 280 805 M 710 960 Q 665 835 560 805',
        circlePath(165, 865, 38, 16),
        circlePath(675, 865, 38, 16),
        circlePath(420, 885, 34, 16),
        polyPath(starPoints(115, 115, 38, 15, 6)),
        polyPath(starPoints(725, 115, 38, 15, 6)),
      ],
    },
    {
      id: 'adults-mystery-lighthouse-storm',
      ageGroup: 'adults',
      titleEn: 'Beacon & Ocean Cliffs',
      titleFa: 'فانوس دریایی و صخره‌ها',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 255,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 40 40 L 800 40 L 800 960 L 40 960 Z',
        'M 420 120 L 468 180 L 478 215 L 505 215 L 505 255 L 480 255 L 486 335 L 515 335 L 515 370 L 490 370 L 540 725 L 690 725 L 745 815 L 95 815 L 150 725 L 300 725 L 350 370 L 325 370 L 325 335 L 354 335 L 360 255 L 335 255 L 335 215 L 362 215 L 372 180 Z',
      ],
      hintPaths: [
        'M 360 255 L 480 255',
      ],
      coloringPaths: [
        // Sweeping lighthouse light beams slicing edge-to-edge
        'M 355 290 L 40 165 M 355 315 L 40 315 M 485 290 L 800 165 M 485 315 L 800 315',
        // Stripes & windows
        'M 335 455 L 505 455 M 325 545 L 515 545 M 312 635 L 528 635',
        'M 395 655 L 445 655 L 445 725 L 395 725 Z',
        // Cliffside boulders & crashing waves
        'M 40 815 Q 230 765 420 815 Q 610 865 800 815',
        'M 40 885 Q 210 835 385 885 Q 560 935 800 880',
        'M 40 940 Q 245 900 440 940 Q 625 975 800 935',
        // Birds & sky clouds
        'M 135 465 Q 165 435 195 465 Q 225 435 255 465',
        'M 585 415 Q 615 385 645 415 Q 675 385 705 415',
        circlePath(680, 115, 42, 18),
      ],
    },
    {
      id: 'adults-mystery-lion-mosaic',
      ageGroup: 'adults',
      titleEn: 'Geometric Lion King',
      titleFa: 'شیر موزاییکی',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 265,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        // Monumental mane outer crown spanning full page width & height
        'M 420 55 L 595 145 L 745 275 L 795 465 L 735 675 L 615 835 L 420 945 L 225 835 L 105 675 L 45 465 L 95 275 L 245 145 Z',
      ],
      hintPaths: [
        'M 305 435 L 380 455 L 340 480 Z M 535 435 L 460 455 L 500 480 Z',
      ],
      coloringPaths: [
        // Crisp center symmetry & geometric mane crystal facets
        'M 420 55 L 420 945',
        'M 245 145 L 420 265 L 595 145',
        'M 95 275 L 265 345 L 420 265 L 575 345 L 745 275',
        'M 45 465 L 235 485 L 265 345 M 795 465 L 605 485 L 575 345',
        'M 105 675 L 255 620 L 235 485 M 735 675 L 585 620 L 605 485',
        'M 225 835 L 335 720 L 255 620 M 615 835 L 505 720 L 585 620',
        'M 335 720 L 420 825 L 505 720',
        'M 265 345 L 340 435 L 420 355 L 500 435 L 575 345',
        'M 340 435 L 385 575 L 420 465 L 455 575 L 500 435',
        'M 385 575 L 455 575 L 420 635 Z',
        'M 385 575 L 255 620 L 335 720 L 420 635 L 505 720 L 585 620 L 455 575',
        'M 235 485 L 340 480 L 385 575 M 605 485 L 500 480 L 455 575',
      ],
    },
    {
      id: 'adults-mystery-violin-symphony',
      ageGroup: 'adults',
      titleEn: 'Violin & Celestial Ribbon',
      titleFa: 'ویولن و سمفونی',
      categoryEn: 'Music & Crafts',
      categoryFa: 'موسیقی و هنر',
      defaultDots: 255,
      viewBox: [0, 0, 840, 1000],
      dotPaths: [
        'M 40 40 L 800 40 L 800 960 L 40 960 Z',
        'M 420 115 C 455 115 465 155 448 185 L 455 345 C 540 350 580 410 555 475 C 520 535 505 555 535 585 C 605 615 625 730 560 805 C 510 860 465 875 420 875 C 375 875 330 860 280 805 C 215 730 235 615 305 585 C 335 555 320 535 285 475 C 260 410 300 350 385 345 L 392 185 C 375 155 385 115 420 115 Z',
      ],
      hintPaths: [
        'M 400 290 L 440 290 L 450 560 L 390 560 Z',
      ],
      coloringPaths: [
        // Bow crossing diagonally edge-to-edge
        'M 110 825 L 730 205',
        // Sweeping musical staff ribbon wrapping behind violin
        'M 40 265 Q 230 185 420 265 Q 610 345 800 265',
        'M 40 735 Q 230 655 420 735 Q 610 815 800 735',
        // Violin interior strings, f-holes, tailpiece
        'M 398 240 L 442 240 L 448 570 L 392 570 Z',
        'M 385 735 L 455 735 L 438 860 L 402 860 Z',
        'M 406 190 L 406 815 M 416 190 L 416 815 M 425 190 L 425 815 M 434 190 L 434 815',
        'M 335 560 C 310 595 335 660 315 695 M 505 560 C 530 595 505 660 525 695',
        // Art Deco corner diamond accents
        'M 40 120 L 120 40 M 720 40 L 800 120 M 40 880 L 120 960 M 720 960 L 800 880',
        circlePath(165, 165, 32, 16),
        circlePath(675, 835, 32, 16),
      ],
    },
    {
      id: 'adults-owl',
      ageGroup: 'adults',
      titleEn: 'Barn Owl',
      titleFa: 'جغد شب',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 108,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 135 C 585 135 645 170 675 215 L 730 145 L 710 275 C 765 345 775 470 740 595 C 710 700 665 775 615 805 L 640 855 L 545 855 L 535 818 L 465 818 L 455 855 L 360 855 L 385 805 C 335 775 290 700 260 595 C 225 470 235 345 290 275 L 270 145 L 325 215 C 355 170 415 135 500 135 Z',
      ],
      hintPaths: [
        circlePath(410, 315, 62, 24),
        circlePath(590, 315, 62, 24),
      ],
      coloringPaths: [
        circlePath(410, 315, 76, 28),
        circlePath(590, 315, 76, 28),
        circlePath(410, 315, 36, 20),
        circlePath(590, 315, 36, 20),
        circlePath(398, 305, 11, 12),
        circlePath(578, 305, 11, 12),
        'M 472 345 L 528 345 L 500 415 Z',
        'M 325 215 Q 410 245 500 232 Q 590 245 675 215',
        'M 295 450 C 345 545 322 668 292 732',
        'M 705 450 C 655 545 678 668 708 732',
        'M 405 480 Q 450 520 495 480 Q 545 520 595 480',
        'M 380 545 Q 440 590 500 545 Q 560 590 620 545',
        'M 375 615 Q 438 660 500 615 Q 562 660 625 615',
        'M 390 685 Q 445 725 500 685 Q 555 725 610 685',
        'M 190 855 L 810 855',
        'M 210 855 Q 170 830 140 845 M 780 855 Q 830 820 860 838',
      ],
    },
    {
      id: 'adults-eiffel',
      ageGroup: 'adults',
      titleEn: 'Eiffel Tower',
      titleFa: 'برج ایفل',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 112,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 85 L 512 180 L 525 180 L 535 335 L 570 335 L 570 370 L 548 370 C 570 485 605 585 645 645 L 675 645 L 675 680 L 660 680 C 705 745 770 805 835 855 L 660 855 C 620 755 565 715 500 715 C 435 715 380 755 340 855 L 165 855 C 230 805 295 745 340 680 L 325 680 L 325 645 L 355 645 C 395 585 430 485 452 370 L 430 370 L 430 335 L 465 335 L 475 180 L 488 180 Z',
      ],
      hintPaths: [
        'M 455 370 L 545 370',
        'M 355 645 L 645 645',
      ],
      coloringPaths: [
        'M 452 370 L 548 370 M 465 335 L 535 335',
        'M 355 645 L 645 645 M 340 680 L 660 680',
        'M 465 370 L 420 645 M 535 370 L 580 645',
        'M 485 425 L 515 425 M 472 485 L 528 485 M 455 550 L 545 550 M 438 610 L 562 610',
        'M 485 425 L 528 485 M 515 425 L 472 485 M 472 485 L 545 550 M 528 485 L 455 550 M 455 550 L 562 610 M 545 550 L 438 610',
        'M 378 680 L 235 855 M 622 680 L 765 855',
        'M 395 725 L 315 725 M 605 725 L 685 725',
        'M 310 785 L 220 785 M 690 785 L 780 785',
        'M 120 855 L 880 855',
        'M 145 855 C 145 770 215 770 215 855 M 785 855 C 785 770 855 770 855 855',
      ],
    },
    {
      id: 'adults-lighthouse',
      ageGroup: 'adults',
      titleEn: 'Coastal Lighthouse',
      titleFa: 'فانوس دریایی ساحل',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 100,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 115 L 555 180 L 565 215 L 595 215 L 595 255 L 568 255 L 575 340 L 610 340 L 610 375 L 580 375 L 635 760 L 820 760 L 875 860 L 125 860 L 180 760 L 365 760 L 420 375 L 390 375 L 390 340 L 425 340 L 432 255 L 405 255 L 405 215 L 435 215 L 445 180 Z',
      ],
      hintPaths: [
        'M 432 255 L 568 255',
        'M 425 340 L 575 340',
      ],
      coloringPaths: [
        'M 455 255 L 455 340 M 545 255 L 545 340 M 500 255 L 500 340',
        'M 405 460 L 595 460 M 392 560 L 608 560 M 378 660 L 622 660',
        'M 472 680 L 528 680 L 528 760 L 472 760 Z',
        'M 480 495 L 520 495 L 520 545 L 480 545 Z',
        'M 485 385 L 515 385 L 515 430 L 485 430 Z',
        'M 400 295 L 135 215 M 400 315 L 120 305 M 600 295 L 865 215 M 600 315 L 880 305',
        'M 105 805 Q 190 770 275 805 M 725 805 Q 810 770 895 805',
        'M 110 885 Q 230 855 350 885 Q 470 915 590 885 Q 710 855 830 885 L 895 875',
        'M 180 440 Q 210 415 240 440 Q 270 415 300 440',
        'M 720 400 Q 748 378 776 400 Q 804 378 832 400',
      ],
    },
    {
      id: 'adults-compass',
      ageGroup: 'adults',
      titleEn: 'Compass Rose',
      titleFa: 'قطب‌نمای دریانوردان',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 112,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(compassOuter),
        circlePath(500, 500, 315, 48),
      ],
      hintPaths: [
        circlePath(500, 500, 62, 24),
      ],
      coloringPaths: [
        polyPath(compassMinor),
        circlePath(500, 500, 355, 48),
        circlePath(500, 500, 285, 48),
        circlePath(500, 500, 68, 28),
        circlePath(500, 500, 30, 18),
        'M 500 95 L 500 905 M 95 500 L 905 500',
        'M 215 215 L 785 785 M 785 215 L 215 785',
        'M 500 185 L 525 460 M 500 815 L 475 540 M 185 500 L 460 475 M 815 500 L 540 525',
      ],
    },
    {
      id: 'adults-lotus-mandala',
      ageGroup: 'adults',
      titleEn: 'Lotus Mandala',
      titleFa: 'ماندالای نیلوفر',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 120,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(lotusOuterPts),
        polyPath(lotusInnerPts),
      ],
      hintPaths: [
        circlePath(500, 500, 110, 28),
      ],
      coloringPaths: [
        circlePath(500, 500, 130, 36),
        circlePath(500, 500, 90, 28),
        circlePath(500, 500, 48, 20),
        circlePath(500, 500, 18, 14),
        ...Array.from({ length: 8 }, (_, i) => {
          const deg = -90 + i * 45;
          const [x1, y1] = polar(500, 500, 130, deg);
          const [x2, y2] = polar(500, 500, 385, deg);
          const [cx, cy] = polar(500, 500, 250, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(cx, cy, 24, 16)}`;
        }),
        ...Array.from({ length: 8 }, (_, i) => {
          const deg = -67.5 + i * 45;
          const [cx, cy] = polar(500, 500, 345, deg);
          return circlePath(cx, cy, 18, 14);
        }),
      ],
    },
    {
      id: 'adults-mountains',
      ageGroup: 'adults',
      titleEn: 'Alpine Peaks',
      titleFa: 'قله‌های کوهستان',
      categoryEn: 'Botanical & Nature',
      categoryFa: 'گیاهان و طبیعت',
      defaultDots: 96,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 105 710 L 265 445 L 350 540 L 515 215 L 675 510 L 745 435 L 895 710 Z',
        arcPath(500, 500, 390, 205, 335, 24),
      ],
      hintPaths: [
        'M 515 215 L 445 360 L 485 335 L 515 375 L 548 338 L 590 360',
      ],
      coloringPaths: [
        'M 445 358 L 485 332 L 515 375 L 550 335 L 592 362',
        'M 218 520 L 250 495 L 270 525 L 298 498 L 320 515',
        'M 695 495 L 725 470 L 745 505 L 775 478 L 795 500',
        circlePath(735, 255, 58, 24),
        'M 145 770 L 855 770 M 220 820 L 780 820 M 320 870 L 680 870',
        'M 200 710 L 235 615 L 270 710 Z M 235 615 L 235 710',
        'M 755 710 L 795 595 L 835 710 Z M 795 595 L 795 710',
        'M 685 710 L 718 635 L 750 710 Z',
        'M 515 215 L 495 450 L 465 555 L 485 710',
      ],
    },
    {
      id: 'adults-stag',
      ageGroup: 'adults',
      titleEn: 'Majestic Stag',
      titleFa: 'گوزن باشکوه',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 118,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 885 L 365 655 L 395 535 L 265 445 L 395 460 L 415 395 L 330 295 L 210 315 L 275 260 L 185 180 L 295 215 L 335 120 L 355 235 L 435 280 L 420 140 L 455 275 L 465 395 Q 500 375 535 395 L 545 275 L 580 140 L 565 280 L 645 235 L 665 120 L 705 215 L 815 180 L 725 260 L 790 315 L 670 295 L 585 395 L 605 460 L 735 445 L 605 535 L 635 655 Z',
      ],
      hintPaths: [
        'M 420 535 L 460 550',
        'M 580 535 L 540 550',
      ],
      coloringPaths: [
        'M 405 520 L 465 550 L 445 568 L 400 535 Z',
        'M 595 520 L 535 550 L 555 568 L 600 535 Z',
        'M 465 645 L 535 645 L 500 695 Z',
        'M 500 395 L 500 885',
        'M 395 535 L 465 645 L 365 655',
        'M 605 535 L 535 645 L 635 655',
        'M 365 655 L 500 765 L 635 655',
        'M 435 465 L 500 520 L 565 465',
        'M 295 452 L 385 480 M 705 452 L 615 480',
        'M 430 785 L 500 765 L 570 785',
      ],
    },
    {
      id: 'adults-camera',
      ageGroup: 'adults',
      titleEn: 'Vintage Camera',
      titleFa: 'دوربین کلاسیک',
      categoryEn: 'Voyages & Icons',
      categoryFa: 'سفر و اشیا',
      defaultDots: 96,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 135 345 L 220 345 L 220 300 L 315 300 L 315 345 L 385 345 L 430 245 L 615 245 L 660 345 L 725 345 L 725 308 L 805 308 L 805 345 L 865 345 L 865 765 L 135 765 Z',
        circlePath(500, 560, 155, 36),
      ],
      hintPaths: [
        circlePath(500, 560, 95, 28),
      ],
      coloringPaths: [
        circlePath(500, 560, 130, 36),
        circlePath(500, 560, 92, 28),
        circlePath(500, 560, 52, 24),
        circlePath(478, 535, 16, 14),
        'M 135 425 L 352 425 M 648 425 L 865 425',
        'M 135 705 L 395 705 M 605 705 L 865 705',
        'M 465 285 L 580 285 L 580 335 L 465 335 Z',
        circlePath(770, 465, 28, 16),
        'M 185 465 L 285 465 L 285 520 L 185 520 Z',
        ...Array.from({ length: 12 }, (_, i) => {
          const [x1, y1] = polar(500, 560, 132, i * 30);
          const [x2, y2] = polar(500, 560, 155, i * 30);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)}`;
        }),
      ],
    },
    {
      id: 'adults-violin',
      ageGroup: 'adults',
      titleEn: 'Classical Violin',
      titleFa: 'ویولن کلاسیک',
      categoryEn: 'Music & Crafts',
      categoryFa: 'موسیقی و هنر',
      defaultDots: 108,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 95 C 535 95 545 140 528 168 L 535 335 C 625 340 670 405 640 475 C 605 535 585 555 615 585 C 690 615 715 735 645 815 C 595 868 545 880 500 880 C 455 880 405 868 355 815 C 285 735 310 615 385 585 C 415 555 395 535 360 475 C 330 405 375 340 465 335 L 472 168 C 455 140 465 95 500 95 Z',
      ],
      hintPaths: [
        'M 480 285 L 520 285 L 530 560 L 470 560 Z',
      ],
      coloringPaths: [
        'M 476 235 L 524 235 L 530 570 L 470 570 Z',
        'M 465 735 L 535 735 L 518 870 L 482 870 Z',
        'M 484 185 L 484 820 M 495 185 L 495 820 M 506 185 L 506 820 M 517 185 L 517 820',
        'M 445 645 L 555 645',
        'M 410 560 C 385 595 415 660 390 695',
        'M 590 560 C 615 595 585 660 610 695',
        circlePath(448, 182, 11, 10),
        circlePath(448, 212, 11, 10),
        circlePath(552, 182, 11, 10),
        circlePath(552, 212, 11, 10),
        'M 465 365 C 615 370 645 430 610 475 C 575 520 555 565 595 605 C 665 635 685 730 625 798',
        'M 535 365 C 385 370 355 430 390 475 C 425 520 445 565 405 605 C 335 635 315 730 375 798',
      ],
    },
    {
      id: 'adults-tall-ship',
      ageGroup: 'adults',
      titleEn: 'Tall Sailing Ship',
      titleFa: 'کشتی بادبانی کهن',
      categoryEn: 'Voyages & Icons',
      categoryFa: 'سفر و اشیا',
      defaultDots: 120,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 495 140 L 650 285 C 610 305 605 345 645 365 L 705 365 C 665 430 665 485 705 530 L 895 620 L 795 700 L 760 800 L 235 800 L 165 655 L 335 655 L 335 585 L 250 585 C 295 520 295 455 250 405 L 345 405 C 385 345 385 285 345 255 L 495 140 Z',
      ],
      hintPaths: [
        'M 495 140 L 495 675',
        'M 345 255 L 345 675',
      ],
      coloringPaths: [
        'M 495 140 L 495 675 M 345 255 L 345 655 M 645 285 L 645 655',
        'M 185 695 L 800 695 M 210 745 L 775 745',
        ...Array.from({ length: 6 }, (_, i) => circlePath(295 + i * 75, 720, 14, 12)),
        'M 355 280 Q 495 315 635 280',
        'M 305 405 Q 495 445 685 405',
        'M 265 530 Q 495 570 705 530',
        'M 495 140 L 405 162 L 495 184 Z',
        'M 105 825 Q 195 785 285 825 Q 375 865 465 825 Q 555 785 645 825 Q 735 865 825 825 L 895 815',
        'M 135 880 Q 250 845 365 880 Q 480 915 595 880 Q 710 845 825 880',
      ],
    },
    {
      id: 'adults-crescent-botanical',
      ageGroup: 'adults',
      titleEn: 'Crescent & Botanicals',
      titleFa: 'هلال ماه و گیاهان',
      categoryEn: 'Botanical & Nature',
      categoryFa: 'گیاهان و طبیعت',
      defaultDots: 100,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 645 165 C 405 120 175 280 175 510 C 175 745 395 895 635 835 C 745 805 820 735 865 655 C 715 745 505 710 420 555 C 335 400 415 225 585 185 Z',
        polyPath(starPoints(710, 325, 95, 38, 8)),
      ],
      hintPaths: [
        circlePath(615, 225, 24, 16),
      ],
      coloringPaths: [
        'M 255 625 Q 355 565 435 665 Q 325 715 255 625 Z',
        'M 345 735 Q 435 685 505 785 Q 395 825 345 735 Z',
        'M 215 475 Q 295 435 355 515 Q 275 565 215 475 Z',
        'M 265 325 Q 340 295 395 375 Q 315 415 265 325 Z',
        'M 345 215 Q 425 205 460 285 Q 385 305 345 215 Z',
        circlePath(515, 765, 24, 16),
        circlePath(290, 560, 18, 14),
        circlePath(340, 425, 16, 14),
        polyPath(starPoints(615, 490, 48, 20, 4)),
        polyPath(starPoints(805, 455, 38, 16, 4)),
        polyPath(starPoints(545, 295, 36, 15, 4)),
      ],
    },
    {
      id: 'adults-wolf',
      ageGroup: 'adults',
      titleEn: 'Geometric Wolf',
      titleFa: 'گرگ هندسی',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 96,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [wolfOutline],
      hintPaths: [
        'M 380 485 L 445 505 L 415 530 Z',
        'M 620 485 L 555 505 L 585 530 Z',
      ],
      coloringPaths: [
        'M 500 260 L 500 845',
        'M 390 275 L 500 415 L 610 275',
        'M 295 395 L 500 415 L 705 395',
        'M 295 395 L 380 485 L 500 415 L 620 485 L 705 395',
        'M 250 185 L 340 330 L 390 275',
        'M 750 185 L 660 330 L 610 275',
        'M 220 500 L 380 485 L 345 695 M 780 500 L 620 485 L 655 695',
        'M 380 485 L 455 655 L 500 415 L 545 655 L 620 485',
        'M 455 655 L 545 655 L 500 715 Z',
        'M 455 655 L 345 695 L 500 785 L 655 695 L 545 655',
        'M 250 615 L 405 790 M 750 615 L 595 790',
        'M 445 505 L 380 485 L 415 535 Z M 555 505 L 620 485 L 585 535 Z',
      ],
    },
    {
      id: 'adults-koi',
      ageGroup: 'adults',
      titleEn: 'Graceful Koi Fish',
      titleFa: 'ماهی کوی ژاپنی',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 112,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 485 135 C 615 150 675 265 655 395 C 760 405 835 455 815 515 C 765 545 695 520 635 490 C 605 600 545 665 590 735 L 715 795 L 585 885 L 485 785 L 355 885 L 395 720 C 315 620 270 495 315 390 C 235 405 165 365 185 305 C 245 275 315 295 365 320 C 385 215 425 135 485 135 Z',
      ],
      hintPaths: [
        circlePath(425, 225, 18, 16),
        circlePath(565, 225, 18, 16),
      ],
      coloringPaths: [
        circlePath(425, 225, 22, 16),
        circlePath(565, 225, 22, 16),
        'M 455 148 Q 375 110 335 165 M 535 148 Q 615 110 655 165',
        'M 365 325 Q 495 375 640 325',
        'M 355 415 Q 425 465 495 415 Q 565 465 625 415',
        'M 345 495 Q 420 545 495 495 Q 570 545 615 495',
        'M 375 575 Q 445 625 515 575 Q 565 615 595 585',
        'M 420 655 Q 485 700 560 655',
        'M 485 785 L 505 855 M 485 785 L 620 835 M 485 785 L 385 835',
        'M 145 575 Q 195 545 245 575 M 165 645 Q 215 615 265 645',
        circlePath(795, 255, 28, 18),
        circlePath(845, 325, 18, 14),
      ],
    },
    {
      id: 'adults-airship',
      ageGroup: 'adults',
      titleEn: 'Vintage Airship',
      titleFa: 'بالن کلاسیک آسمانی',
      categoryEn: 'Voyages & Icons',
      categoryFa: 'سفر و اشیا',
      defaultDots: 108,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 110 C 755 110 835 305 785 490 C 740 635 635 695 595 735 L 560 735 L 595 860 L 405 860 L 440 735 L 405 735 C 365 695 260 635 215 490 C 165 305 245 110 500 110 Z',
      ],
      hintPaths: [
        'M 405 735 L 595 735',
        'M 215 445 Q 500 515 785 445',
      ],
      coloringPaths: [
        'M 500 110 L 500 735',
        'M 500 110 C 375 265 375 535 455 735 M 500 110 C 625 265 625 535 545 735',
        'M 500 110 C 265 265 265 535 425 735 M 500 110 C 735 265 735 535 575 735',
        'M 208 320 Q 500 390 792 320',
        'M 212 445 Q 500 515 788 445',
        'M 255 565 Q 500 625 745 565',
        'M 415 765 L 585 765 M 410 810 L 590 810',
        'M 455 765 L 455 860 M 500 765 L 500 860 M 545 765 L 545 860',
        'M 105 255 C 105 215 165 215 170 245 C 210 245 215 285 180 295 L 110 295 Z',
        'M 800 635 C 800 600 855 600 860 628 C 895 628 900 665 865 675 L 805 675 Z',
      ],
    },
    {
      id: 'adults-toranj',
      ageGroup: 'adults',
      titleEn: 'Persian Toranj',
      titleFa: 'ترنج ایرانی',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 120,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(toranjPts),
        circlePath(500, 500, 130, 32),
      ],
      hintPaths: [
        circlePath(500, 500, 52, 20),
      ],
      coloringPaths: [
        circlePath(500, 500, 165, 36),
        circlePath(500, 500, 95, 28),
        circlePath(500, 500, 48, 20),
        ...Array.from({ length: 8 }, (_, i) => {
          const deg = -90 + i * 45;
          const [x1, y1] = polar(500, 500, 48, deg);
          const [x2, y2] = polar(500, 500, 165, deg);
          const [cx, cy] = polar(500, 500, 215, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(cx, cy, 18, 12)}`;
        }),
        polyPath(starPoints(500, 500, 275, 195, 4, -90)),
        polyPath(starPoints(500, 500, 225, 145, 4, -45)),
        circlePath(500, 145, 24, 16),
        circlePath(500, 855, 24, 16),
        circlePath(215, 500, 24, 16),
        circlePath(785, 500, 24, 16),
      ],
    },
    // === 21 NEW INTRICATE ADULT PLATES ===
    {
      id: 'adults-monarch',
      ageGroup: 'adults',
      titleEn: 'Monarch Butterfly',
      titleFa: 'پروانه شهریار',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 136,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 285 C 555 155 785 110 895 225 C 925 320 845 450 705 510 C 815 560 855 705 765 810 C 675 895 545 815 500 680 C 455 815 325 895 235 810 C 145 705 185 560 295 510 C 155 450 75 320 105 225 C 215 110 445 155 500 285 Z',
      ],
      hintPaths: [
        ellipsePath(500, 495, 30, 175, 24),
        'M 482 320 Q 435 205 390 160 M 518 320 Q 565 205 610 160',
      ],
      coloringPaths: [
        ellipsePath(500, 495, 32, 180, 24),
        circlePath(500, 290, 28, 18),
        'M 482 265 Q 430 180 385 145 M 518 265 Q 570 180 615 145',
        circlePath(385, 145, 10, 10),
        circlePath(615, 145, 10, 10),
        // Wing veins right
        'M 530 375 L 855 245 M 532 415 L 835 335 M 530 455 L 775 425 M 528 490 L 690 500',
        'M 526 530 L 795 625 M 524 575 L 780 735 M 518 615 L 705 805 M 512 645 L 615 820',
        // Wing veins left
        'M 470 375 L 145 245 M 468 415 L 165 335 M 470 455 L 225 425 M 472 490 L 310 500',
        'M 474 530 L 205 625 M 476 575 L 220 735 M 482 615 L 295 805 M 488 645 L 385 820',
        // Scalloped border dots
        circlePath(795, 225, 18, 12),
        circlePath(840, 280, 16, 12),
        circlePath(775, 365, 16, 12),
        circlePath(205, 225, 18, 12),
        circlePath(160, 280, 16, 12),
        circlePath(225, 365, 16, 12),
        circlePath(725, 745, 18, 12),
        circlePath(275, 745, 18, 12),
        circlePath(645, 795, 14, 12),
        circlePath(355, 795, 14, 12),
      ],
    },
    {
      id: 'adults-eagle',
      ageGroup: 'adults',
      titleEn: 'Soaring Eagle',
      titleFa: 'عقاب بلندپرواز',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 140,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 285 L 575 235 L 620 265 L 560 315 C 675 280 805 225 905 180 L 855 265 L 915 290 L 830 345 L 885 385 L 795 415 L 835 460 L 725 465 L 615 475 L 575 565 L 635 745 L 555 725 L 530 825 L 500 745 L 470 825 L 445 725 L 365 745 L 425 565 L 385 475 L 275 465 L 165 460 L 205 415 L 115 385 L 170 345 L 85 290 L 145 265 L 95 180 C 195 225 325 280 440 315 L 380 265 L 425 235 Z',
      ],
      hintPaths: [
        'M 465 390 Q 500 420 535 390',
        circlePath(530, 260, 8, 10),
      ],
      coloringPaths: [
        'M 425 315 Q 500 365 575 315',
        'M 575 235 L 635 255 L 610 278',
        circlePath(538, 258, 10, 12),
        'M 425 315 C 435 435 435 515 450 585 M 575 315 C 565 435 565 515 550 585',
        'M 455 415 Q 500 450 545 415 M 450 475 Q 500 510 550 475 M 458 535 Q 500 568 542 535',
        'M 560 355 L 855 265 M 565 388 L 830 345 M 565 422 L 795 415',
        'M 440 355 L 145 265 M 435 388 L 170 345 M 435 422 L 205 415',
        'M 435 585 Q 500 620 565 585',
        'M 465 620 L 425 725 M 500 620 L 500 745 M 535 620 L 575 725',
      ],
    },
    {
      id: 'adults-dolphin',
      ageGroup: 'adults',
      titleEn: 'Leaping Dolphin',
      titleFa: 'دلفین جهنده',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 116,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 135 575 C 195 365 405 215 625 255 L 675 155 L 710 285 C 815 355 865 495 820 655 L 895 725 L 795 745 L 765 835 L 715 735 C 660 685 655 555 565 465 L 515 555 L 485 455 C 395 455 315 520 265 605 L 185 645 Z',
      ],
      hintPaths: [
        circlePath(295, 445, 14, 12),
        'M 165 605 Q 235 595 295 535',
      ],
      coloringPaths: [
        circlePath(295, 445, 16, 14),
        circlePath(292, 442, 6, 10),
        'M 170 595 Q 245 585 320 515',
        'M 285 575 C 365 455 535 425 685 585',
        'M 105 745 Q 210 695 315 745 Q 420 795 525 745 Q 630 695 735 745 Q 815 785 895 745',
        'M 135 815 Q 260 775 385 815 Q 510 855 635 815 Q 760 775 865 815',
        'M 195 875 Q 345 845 495 875 Q 645 905 795 875',
        circlePath(205, 315, 22, 14),
        circlePath(155, 365, 14, 12),
        circlePath(265, 255, 16, 12),
      ],
    },
    {
      id: 'adults-hummingbird',
      ageGroup: 'adults',
      titleEn: 'Hummingbird & Blossom',
      titleFa: 'مرغ مگس‌خوار و گل',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 132,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 145 205 L 335 335 C 405 265 495 255 555 295 C 625 185 735 125 865 135 C 835 245 765 345 665 415 L 775 385 C 745 460 665 510 565 515 C 575 610 625 725 715 835 L 595 795 L 545 875 L 495 745 C 435 665 385 575 375 475 L 255 445 L 355 405 L 145 205 Z',
        'M 240 615 C 155 565 110 655 170 725 C 125 805 215 875 285 815 C 365 865 425 775 365 715 C 415 645 335 565 240 615 Z',
      ],
      hintPaths: [
        circlePath(425, 345, 14, 12),
        circlePath(265, 720, 32, 16),
      ],
      coloringPaths: [
        circlePath(425, 345, 16, 14),
        circlePath(422, 342, 6, 10),
        'M 565 315 L 825 185 M 575 355 L 795 265 M 585 395 L 745 335',
        'M 425 465 C 465 545 495 625 515 695',
        'M 465 455 Q 515 475 555 435',
        'M 535 545 L 655 785 M 515 585 L 595 795',
        circlePath(265, 720, 38, 20),
        circlePath(265, 720, 16, 12),
        'M 240 615 L 265 682 M 170 725 L 228 720 M 285 815 L 268 758 M 365 715 L 302 720',
      ],
    },
    {
      id: 'adults-peacock',
      ageGroup: 'adults',
      titleEn: 'Peacock Fan',
      titleFa: 'طاووس پرگشوده',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 148,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        arcPath(500, 560, 415, 188, 352, 34),
        'M 90 500 L 185 575 C 245 645 345 695 450 695 L 435 835 L 400 860 L 475 860 L 475 725 L 525 725 L 525 860 L 600 860 L 565 835 L 550 695 C 655 695 755 645 815 575 L 910 500',
      ],
      hintPaths: [
        ellipsePath(500, 585, 58, 125, 22),
      ],
      coloringPaths: [
        ellipsePath(500, 585, 62, 130, 24),
        circlePath(500, 425, 42, 20),
        circlePath(486, 418, 9, 10),
        circlePath(514, 418, 9, 10),
        'M 488 438 L 512 438 L 500 465 Z',
        'M 500 383 L 478 335 M 500 383 L 500 325 M 500 383 L 522 335',
        circlePath(478, 332, 9, 10),
        circlePath(500, 322, 9, 10),
        circlePath(522, 332, 9, 10),
        // Radiant fan feathers & eye-spots
        ...Array.from({ length: 11 }, (_, i) => {
          const deg = 195 + i * 15;
          const [x1, y1] = polar(500, 560, 125, deg);
          const [x2, y2] = polar(500, 560, 395, deg);
          const [ex, ey] = polar(500, 560, 335, deg);
          const [ix, iy] = polar(500, 560, 235, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(ex, ey, 26, 14)} ${circlePath(ex, ey, 11, 10)} ${circlePath(ix, iy, 15, 12)}`;
        }),
      ],
    },
    {
      id: 'adults-sea-turtle',
      ageGroup: 'adults',
      titleEn: 'Sea Turtle',
      titleFa: 'لاک‌پشت دریایی',
      categoryEn: 'Wildlife',
      categoryFa: 'حیات‌وحش',
      defaultDots: 128,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 105 C 555 105 585 165 560 235 L 575 280 C 665 255 775 225 895 270 C 865 365 765 445 685 450 C 705 545 680 655 625 715 C 685 755 715 820 675 865 C 625 875 565 825 535 765 L 500 845 L 465 765 C 435 825 375 875 325 865 C 285 820 315 755 375 715 C 320 655 295 545 315 450 C 235 445 135 365 105 270 C 225 225 335 255 425 280 L 440 235 C 415 165 445 105 500 105 Z',
      ],
      hintPaths: [
        ellipsePath(500, 505, 145, 200, 28),
      ],
      coloringPaths: [
        ellipsePath(500, 505, 165, 215, 32),
        // Central hexagonal shell plates
        polyPath([[500, 350], [565, 390], [565, 460], [500, 495], [435, 460], [435, 390]]),
        polyPath([[500, 495], [565, 535], [565, 605], [500, 645], [435, 605], [435, 535]]),
        'M 500 290 L 500 350 M 500 645 L 500 720',
        'M 435 390 L 365 365 M 565 390 L 635 365',
        'M 435 460 L 340 485 M 565 460 L 660 485',
        'M 435 535 L 345 555 M 565 535 L 655 555',
        'M 435 605 L 385 655 M 565 605 L 615 655',
        // Flipper scales
        circlePath(465, 165, 10, 10),
        circlePath(535, 165, 10, 10),
        'M 735 315 Q 785 330 825 295 M 705 370 Q 755 385 805 355',
        'M 265 315 Q 215 330 175 295 M 295 370 Q 245 385 195 355',
      ],
    },
    {
      id: 'adults-taj-mahal',
      ageGroup: 'adults',
      titleEn: 'Taj Mahal',
      titleFa: 'تاج محل',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 144,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 95 820 L 125 820 L 135 460 L 118 445 L 155 400 L 192 445 L 175 460 L 185 745 L 255 745 L 255 565 L 315 565 L 335 495 L 385 495 C 370 385 415 280 488 225 L 500 135 L 512 225 C 585 280 630 385 615 495 L 665 495 L 685 565 L 745 565 L 745 745 L 815 745 L 825 460 L 808 445 L 845 400 L 882 445 L 865 460 L 875 820 L 905 820 L 905 865 L 95 865 Z',
      ],
      hintPaths: [
        'M 425 745 L 425 585 Q 500 500 575 585 L 575 745',
      ],
      coloringPaths: [
        'M 185 745 L 815 745 M 115 820 L 885 820',
        'M 255 565 L 745 565 M 335 495 L 665 495',
        // Central iwan arch
        'M 418 745 L 418 585 Q 500 495 582 585 L 582 745',
        'M 455 745 L 455 645 Q 500 595 545 645 L 545 745',
        // Side arches
        'M 285 745 L 285 645 Q 325 600 365 645 L 365 745',
        'M 635 745 L 635 645 Q 675 600 715 645 L 715 745',
        'M 285 620 L 285 590 Q 325 565 365 590 L 365 620',
        'M 635 620 L 635 590 Q 675 565 715 590 L 715 620',
        // Minaret bands
        'M 129 555 L 181 555 M 127 655 L 183 655',
        'M 819 555 L 871 555 M 817 655 L 873 655',
        // Reflection pool lines
        'M 465 865 L 445 925 M 535 865 L 555 925',
      ],
    },
    {
      id: 'adults-azadi',
      ageGroup: 'adults',
      titleEn: 'Azadi Tower',
      titleFa: 'برج آزادی تهران',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 132,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 120 845 C 245 735 320 555 345 360 L 375 335 L 395 275 L 425 265 L 435 160 L 465 130 L 535 130 L 565 160 L 575 265 L 605 275 L 625 335 L 655 360 C 680 555 755 735 880 845 L 650 845 C 625 660 595 510 500 510 C 405 510 375 660 350 845 Z',
      ],
      hintPaths: [
        'M 365 445 L 635 445',
        'M 405 335 L 595 335',
      ],
      coloringPaths: [
        'M 100 845 L 900 845',
        'M 425 265 L 575 265 M 375 335 L 625 335 M 345 360 L 655 360',
        'M 458 170 L 458 265 M 500 165 L 500 265 M 542 170 L 542 265',
        'M 420 275 L 420 335 M 460 275 L 460 335 M 500 275 L 500 335 M 540 275 L 540 335 M 580 275 L 580 335',
        // Sweeping marble rib lines
        'M 345 360 C 315 565 275 725 185 845',
        'M 405 360 C 385 495 350 615 265 845',
        'M 655 360 C 685 565 725 725 815 845',
        'M 595 360 C 615 495 650 615 735 845',
        // Pointed Persian inner arch
        'M 390 845 C 405 680 430 555 500 540 C 570 555 595 680 610 845',
        // Geometric diamond tiles on top band
        'M 445 405 L 472 380 L 500 405 L 472 430 Z M 500 405 L 528 380 L 555 405 L 528 430 Z',
        'M 395 405 L 422 380 L 445 405 L 422 430 Z M 555 405 L 578 380 L 605 405 L 578 430 Z',
      ],
    },
    {
      id: 'adults-persepolis',
      ageGroup: 'adults',
      titleEn: 'Persepolis Capital',
      titleFa: 'سرستون تخت جمشید',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 136,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 125 225 C 145 145 255 150 285 210 L 345 185 L 385 245 L 465 245 L 465 295 L 535 295 L 535 245 L 615 245 L 655 185 L 715 210 C 745 150 855 145 875 225 L 860 325 L 775 375 L 725 460 L 615 460 L 615 535 L 565 555 L 565 865 L 435 865 L 435 555 L 385 535 L 385 460 L 275 460 L 225 375 L 140 325 Z',
      ],
      hintPaths: [
        'M 435 555 L 565 555',
        'M 385 460 L 615 460',
      ],
      coloringPaths: [
        // Fluted stone column shafts
        'M 458 555 L 458 865 M 486 555 L 486 865 M 514 555 L 514 865 M 542 555 L 542 865',
        'M 405 500 L 595 500 M 435 595 L 565 595 M 435 825 L 565 825',
        // Twin bull scrolls and collar carvings
        circlePath(225, 255, 28, 16),
        circlePath(775, 255, 28, 16),
        circlePath(425, 395, 26, 16),
        circlePath(575, 395, 26, 16),
        'M 315 265 Q 365 325 305 385 Q 255 415 225 375',
        'M 685 265 Q 635 325 695 385 Q 745 415 775 375',
        'M 455 345 L 545 345 M 445 375 L 555 375 M 455 405 L 545 405',
        'M 365 865 L 635 865',
      ],
    },
    {
      id: 'adults-boteh',
      ageGroup: 'adults',
      titleEn: 'Persian Boteh Paisley',
      titleFa: 'بته‌جقه ایرانی',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 130,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 520 115 C 635 125 695 215 625 270 C 575 240 535 285 605 355 C 745 465 785 665 655 805 C 540 915 335 895 245 755 C 165 625 215 445 345 335 C 435 255 450 155 520 115 Z',
      ],
      hintPaths: [
        'M 465 445 C 565 495 595 625 515 705 C 435 775 335 725 335 625 C 335 535 405 475 465 445 Z',
      ],
      coloringPaths: [
        'M 475 385 C 615 455 665 635 565 755 C 465 855 305 805 265 655 C 235 535 325 415 475 385 Z',
        'M 465 455 C 555 505 585 620 515 695 C 445 765 345 725 335 630 C 330 545 395 480 465 455 Z',
        circlePath(445, 610, 48, 22),
        circlePath(445, 610, 22, 14),
        ...Array.from({ length: 8 }, (_, i) => {
          const [cx, cy] = polar(445, 610, 74, i * 45);
          return circlePath(cx, cy, 14, 12);
        }),
        circlePath(535, 225, 20, 14),
        circlePath(515, 305, 16, 12),
        circlePath(440, 355, 14, 12),
        circlePath(360, 415, 14, 12),
        circlePath(295, 505, 13, 12),
        circlePath(590, 465, 14, 12),
        circlePath(645, 565, 14, 12),
        circlePath(640, 670, 14, 12),
        circlePath(585, 760, 14, 12),
      ],
    },
    {
      id: 'adults-girih',
      ageGroup: 'adults',
      titleEn: 'Girih 12-Point Star',
      titleFa: 'شمسه دوازده‌پر',
      categoryEn: 'Persian Heritage',
      categoryFa: 'نقش‌مایه ایرانی',
      defaultDots: 144,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(starPoints(500, 500, 415, 310, 12)),
        polyPath(starPoints(500, 500, 225, 125, 12, -75)),
      ],
      hintPaths: [
        circlePath(500, 500, 88, 24),
      ],
      coloringPaths: [
        circlePath(500, 500, 435, 48),
        circlePath(500, 500, 295, 36),
        circlePath(500, 500, 92, 24),
        circlePath(500, 500, 42, 16),
        ...Array.from({ length: 12 }, (_, i) => {
          const deg = -90 + i * 30;
          const [x1, y1] = polar(500, 500, 92, deg);
          const [x2, y2] = polar(500, 500, 415, deg);
          const [px, py] = polar(500, 500, 355, deg + 15);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(px, py, 14, 10)}`;
        }),
      ],
    },
    {
      id: 'adults-rose-window',
      ageGroup: 'adults',
      titleEn: 'Gothic Rose Window',
      titleFa: 'پنجره گوتیک',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 142,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        circlePath(500, 500, 410, 48),
        polyPath(starPoints(500, 500, 275, 165, 12)),
      ],
      hintPaths: [
        circlePath(500, 500, 90, 24),
      ],
      coloringPaths: [
        circlePath(500, 500, 375, 48),
        circlePath(500, 500, 290, 36),
        circlePath(500, 500, 110, 24),
        circlePath(500, 500, 50, 18),
        ...Array.from({ length: 12 }, (_, i) => {
          const deg = -90 + i * 30;
          const [ox, oy] = polar(500, 500, 332, deg);
          const [x1, y1] = polar(500, 500, 110, deg);
          const [x2, y2] = polar(500, 500, 290, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(ox, oy, 34, 14)}`;
        }),
      ],
    },
    {
      id: 'adults-pagoda',
      ageGroup: 'adults',
      titleEn: 'Japanese Pagoda',
      titleFa: 'معبد پاگودا',
      categoryEn: 'Architecture',
      categoryFa: 'معماری',
      defaultDots: 136,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 95 L 512 225 L 555 245 Q 640 310 725 295 L 650 365 L 650 415 Q 725 465 805 450 L 700 520 L 700 575 Q 775 630 865 615 L 745 685 L 745 835 L 820 865 L 180 865 L 255 835 L 255 685 L 135 615 Q 225 630 300 575 L 300 520 L 195 450 Q 275 465 350 415 L 350 365 L 275 295 Q 360 310 445 245 L 488 225 Z',
      ],
      hintPaths: [
        'M 350 365 L 650 365 M 300 520 L 700 520 M 255 685 L 745 685',
      ],
      coloringPaths: [
        'M 350 365 L 650 365 M 300 520 L 700 520 M 255 685 L 745 685 M 255 835 L 745 835',
        'M 390 365 L 390 425 M 445 365 L 445 425 M 555 365 L 555 425 M 610 365 L 610 425',
        'M 340 520 L 340 595 M 420 520 L 420 595 M 580 520 L 580 595 M 660 520 L 660 595',
        'M 455 725 L 545 725 L 545 835 L 455 835 Z M 500 725 L 500 835',
        'M 325 725 L 395 725 L 395 835 L 325 835 Z M 605 725 L 675 725 L 675 835 L 605 835 Z',
        'M 480 155 L 520 155 M 478 185 L 522 185 M 475 215 L 525 215',
        'M 210 865 L 790 865',
        circlePath(215, 225, 48, 22),
      ],
    },
    {
      id: 'adults-rose',
      ageGroup: 'adults',
      titleEn: 'Botanical Rose',
      titleFa: 'گل رز کلاسیک',
      categoryEn: 'Botanical & Nature',
      categoryFa: 'گیاهان و طبیعت',
      defaultDots: 132,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 130 C 615 110 725 185 735 305 C 795 365 775 495 665 545 L 595 575 L 535 585 L 530 695 C 615 645 715 675 765 745 C 695 795 585 785 530 735 L 525 885 L 475 885 L 470 735 C 415 785 305 795 235 745 C 285 675 385 645 470 695 L 465 585 L 405 575 L 335 545 C 225 495 205 365 265 305 C 275 185 385 110 500 130 Z',
      ],
      hintPaths: [
        circlePath(500, 335, 62, 22),
      ],
      coloringPaths: [
        // Swirling rose petals
        'M 500 310 C 535 280 565 335 520 375 C 455 415 415 335 455 275 C 515 205 635 255 615 365 C 595 475 435 495 375 385 C 325 275 415 175 545 185',
        'M 345 465 Q 500 545 655 465',
        'M 425 565 L 465 495 L 500 545 L 535 495 L 575 565',
        // Leaf veins
        'M 530 705 L 745 745 M 575 715 L 625 685 M 635 725 L 685 700 M 585 720 L 625 765',
        'M 470 705 L 255 745 M 425 715 L 375 685 M 365 725 L 315 700 M 415 720 L 375 765',
        'M 475 645 L 435 660 M 525 805 L 560 820',
      ],
    },
    {
      id: 'adults-monstera',
      ageGroup: 'adults',
      titleEn: 'Monstera Leaf',
      titleFa: 'برگ انجیری',
      categoryEn: 'Botanical & Nature',
      categoryFa: 'گیاهان و طبیعت',
      defaultDots: 114,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 105 C 615 145 745 245 795 365 L 655 385 L 820 445 C 835 510 810 565 775 610 L 635 575 L 745 675 C 685 755 605 795 520 775 L 520 905 L 480 905 L 480 775 C 395 795 315 755 255 675 L 365 575 L 225 610 C 190 565 165 510 180 445 L 345 385 L 205 365 C 255 245 385 145 500 105 Z',
      ],
      hintPaths: [
        'M 500 115 L 500 775',
      ],
      coloringPaths: [
        'M 500 110 L 500 775',
        'M 500 225 L 675 265 M 500 325 L 765 370 M 500 445 L 795 495 M 500 565 L 725 645 M 500 665 L 635 735',
        'M 500 225 L 325 265 M 500 325 L 235 370 M 500 445 L 205 495 M 500 565 L 275 645 M 500 665 L 365 735',
        ellipsePath(605, 315, 34, 16, 14),
        ellipsePath(395, 315, 34, 16, 14),
        ellipsePath(585, 505, 38, 18, 14),
        ellipsePath(415, 505, 38, 18, 14),
      ],
    },
    {
      id: 'adults-bonsai',
      ageGroup: 'adults',
      titleEn: 'Bonsai Tree',
      titleFa: 'درخت بونسای',
      categoryEn: 'Botanical & Nature',
      categoryFa: 'گیاهان و طبیعت',
      defaultDots: 138,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 285 735 L 715 735 L 665 865 L 335 865 Z',
        'M 425 735 C 405 635 345 585 375 495 C 245 485 165 405 225 325 C 265 270 365 275 415 315 C 415 215 515 145 615 190 C 705 225 725 320 675 375 C 795 365 855 465 785 535 C 725 585 625 570 575 515 C 535 585 545 655 575 735',
      ],
      hintPaths: [
        'M 285 775 L 715 775',
      ],
      coloringPaths: [
        'M 285 775 L 715 775 M 370 865 L 370 895 L 430 895 L 430 865 M 570 865 L 570 895 L 630 895 L 630 865',
        // Trunk bark texture & branches
        'M 445 735 C 435 615 395 565 445 485 L 485 385 M 555 735 C 525 635 515 565 555 485 L 645 455',
        'M 455 535 L 335 455 M 485 455 L 595 335',
        // Cloud foliage shading curves
        'M 255 375 Q 325 345 395 385 M 465 265 Q 555 215 645 275 M 625 465 Q 705 425 765 485',
        'M 305 435 Q 355 405 405 445 M 515 315 Q 585 285 635 335 M 665 520 Q 715 495 755 525',
      ],
    },
    {
      id: 'adults-sunburst',
      ageGroup: 'adults',
      titleEn: 'Sunburst Mandala',
      titleFa: 'ماندالای خورشیدی',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 152,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(starPoints(500, 500, 415, 295, 16)),
        circlePath(500, 500, 215, 32),
      ],
      hintPaths: [
        circlePath(500, 500, 105, 24),
      ],
      coloringPaths: [
        circlePath(500, 500, 265, 48),
        circlePath(500, 500, 175, 36),
        circlePath(500, 500, 115, 28),
        circlePath(500, 500, 62, 20),
        circlePath(500, 500, 24, 14),
        ...Array.from({ length: 16 }, (_, i) => {
          const deg = -90 + i * 22.5;
          const [x1, y1] = polar(500, 500, 115, deg);
          const [x2, y2] = polar(500, 500, 415, deg);
          const [cx, cy] = polar(500, 500, 240, deg + 11.25);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(cx, cy, 12, 10)}`;
        }),
      ],
    },
    {
      id: 'adults-spirograph',
      ageGroup: 'adults',
      titleEn: 'Spirograph Star Flower',
      titleFa: 'گل هندسی',
      categoryEn: 'Geometric & Mandala',
      categoryFa: 'هندسی و ماندالا',
      defaultDots: 144,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        polyPath(
          Array.from({ length: 64 }, (_, i) => {
            const deg = (i * 360) / 64;
            const rad = (deg * Math.PI) / 180;
            const r = 305 + 108 * Math.cos(8 * rad);
            return polar(500, 500, r, deg);
          }),
        ),
      ],
      hintPaths: [
        circlePath(500, 500, 125, 28),
      ],
      coloringPaths: [
        polyPath(
          Array.from({ length: 64 }, (_, i) => {
            const deg = (i * 360) / 64;
            const rad = (deg * Math.PI) / 180;
            const r = 225 + 80 * Math.cos(8 * rad + Math.PI);
            return polar(500, 500, r, deg);
          }),
        ),
        circlePath(500, 500, 125, 32),
        circlePath(500, 500, 72, 24),
        circlePath(500, 500, 28, 16),
        ...Array.from({ length: 8 }, (_, i) => {
          const deg = i * 45;
          const [x1, y1] = polar(500, 500, 72, deg);
          const [x2, y2] = polar(500, 500, 390, deg);
          const [cx, cy] = polar(500, 500, 310, deg);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)} ${circlePath(cx, cy, 20, 14)}`;
        }),
      ],
    },
    {
      id: 'adults-astrolabe',
      ageGroup: 'adults',
      titleEn: 'Ancient Astrolabe',
      titleFa: 'اسطرلاب کهن',
      categoryEn: 'Astronomy & Myth',
      categoryFa: 'نجوم و اسطوره',
      defaultDots: 140,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 90 C 545 90 555 155 528 180 C 715 195 855 345 855 530 C 855 725 695 880 500 880 C 305 880 145 725 145 530 C 145 345 285 195 472 180 C 445 155 455 90 500 90 Z',
        circlePath(500, 530, 270, 42),
      ],
      hintPaths: [
        circlePath(500, 138, 22, 14),
      ],
      coloringPaths: [
        circlePath(500, 138, 24, 16),
        circlePath(500, 530, 310, 48),
        circlePath(500, 475, 195, 36),
        circlePath(500, 530, 44, 18),
        'M 185 530 L 815 530 M 500 215 L 500 845',
        // Alidade pointer bar
        'M 275 705 L 725 355',
        polyPath(starPoints(500, 530, 215, 105, 4, -45)),
        ...Array.from({ length: 24 }, (_, i) => {
          const [x1, y1] = polar(500, 530, 310, i * 15);
          const [x2, y2] = polar(500, 530, 345, i * 15);
          return `M ${f(x1)} ${f(y1)} L ${f(x2)} ${f(y2)}`;
        }),
      ],
    },
    {
      id: 'adults-phoenix',
      ageGroup: 'adults',
      titleEn: 'Simurgh Phoenix',
      titleFa: 'سیمرغ افسانه‌ای',
      categoryEn: 'Astronomy & Myth',
      categoryFa: 'نجوم و اسطوره',
      defaultDots: 148,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 500 135 L 535 190 L 580 185 L 535 235 C 625 230 745 165 865 145 C 835 255 775 345 685 405 L 795 395 C 745 475 655 525 565 545 C 625 625 705 715 745 845 C 645 805 585 735 540 655 L 515 885 L 470 725 L 425 875 L 435 665 C 365 735 295 815 215 845 C 265 705 345 625 415 545 C 315 525 235 465 195 395 L 305 405 C 215 345 155 255 135 145 C 255 165 375 230 465 235 L 420 185 L 465 190 Z',
      ],
      hintPaths: [
        'M 455 345 Q 500 395 545 345',
      ],
      coloringPaths: [
        circlePath(518, 215, 8, 10),
        'M 500 135 L 500 90 M 482 145 L 460 105 M 518 145 L 540 105',
        circlePath(500, 88, 9, 10),
        'M 535 315 L 825 205 M 545 355 L 795 295 M 555 400 L 755 375',
        'M 465 315 L 175 205 M 455 355 L 205 295 M 445 400 L 245 375',
        'M 455 385 Q 500 420 545 385 M 450 445 Q 500 480 550 445 M 455 505 Q 500 540 545 505',
        'M 465 565 L 425 815 M 535 565 L 515 835 M 555 575 L 675 785',
        circlePath(675, 765, 18, 12),
        circlePath(295, 765, 18, 12),
        circlePath(512, 815, 18, 12),
      ],
    },
    {
      id: 'adults-piano',
      ageGroup: 'adults',
      titleEn: 'Grand Piano',
      titleFa: 'پیانوی رویال',
      categoryEn: 'Music & Crafts',
      categoryFa: 'موسیقی و هنر',
      defaultDots: 126,
      viewBox: [0, 0, 1000, 1000],
      dotPaths: [
        'M 135 520 L 265 185 L 335 165 C 465 135 615 170 675 280 C 715 355 775 375 835 375 C 885 375 895 445 865 520 L 865 655 L 820 655 L 820 855 L 775 855 L 775 655 L 465 655 L 465 855 L 420 855 L 420 655 L 240 655 L 240 855 L 195 855 L 195 655 L 135 655 Z',
      ],
      hintPaths: [
        'M 165 565 L 845 565',
      ],
      coloringPaths: [
        'M 135 520 L 865 520 M 135 585 L 865 585',
        // Piano white keys
        ...Array.from({ length: 18 }, (_, i) => {
          const x = 165 + i * 38;
          return `M ${x} 520 L ${x} 585`;
        }),
        // Piano black keys
        ...[0, 1, 3, 4, 5, 7, 8, 10, 11, 12, 14, 15].map((i) => {
          const x = 192 + i * 38;
          return `M ${x} 520 L ${x} 558 L ${x + 20} 558 L ${x + 20} 520 Z`;
        }),
        // Raised lid & interior harp strings
        'M 215 520 L 315 215 L 675 280',
        'M 335 235 L 335 495 M 375 245 L 375 495 M 415 255 L 415 495 M 455 268 L 455 495',
        'M 640 520 L 660 285',
        'M 495 655 L 495 805 L 445 805 L 445 835 L 545 835 L 545 805 L 495 805',
      ],
    },
  ];
}

const outDir = path.join(process.cwd(), 'src/data/dot-to-dot');
fs.mkdirSync(outDir, { recursive: true });

const kids = buildKidsShapes();
const adults = buildAdultsShapes();

fs.writeFileSync(path.join(outDir, 'kids.json'), JSON.stringify(kids, null, 2), 'utf8');
fs.writeFileSync(path.join(outDir, 'adults.json'), JSON.stringify(adults, null, 2), 'utf8');

console.log(`Generated ${kids.length} kids shapes and ${adults.length} adult shapes in src/data/dot-to-dot/`);
