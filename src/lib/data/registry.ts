import type {
  AgeGroup,
  CrosswordThemeBank,
  DotShapeDefinition,
  Language,
} from '@/lib/types';

// English crossword theme banks
import enWorldTravel from '@/data/crosswords/en/world-travel.json';
import enNatureWildlife from '@/data/crosswords/en/nature-wildlife.json';
import enFoodKitchen from '@/data/crosswords/en/food-kitchen.json';
import enScienceSpace from '@/data/crosswords/en/science-space.json';
import enArtsCinema from '@/data/crosswords/en/arts-cinema.json';
import enHistoryMyth from '@/data/crosswords/en/history-myth.json';
import enEverydayLife from '@/data/crosswords/en/everyday-life.json';
import enGeneralKnowledge from '@/data/crosswords/en/general-knowledge.json';

// Persian crossword theme banks
import faTabiatHeyvanat from '@/data/crosswords/fa/tabiat-heyvanat.json';
import faAshpaziGhaza from '@/data/crosswords/fa/ashpazi-ghaza.json';
import faJoghrafiaShahrha from '@/data/crosswords/fa/joghrafia-shahrha.json';
import faElmFaza from '@/data/crosswords/fa/elm-faza.json';
import faAdabiatFarhang from '@/data/crosswords/fa/adabiat-farhang.json';
import faTarikhTamaddon from '@/data/crosswords/fa/tarikh-tamaddon.json';
import faZendegiRoozmareh from '@/data/crosswords/fa/zendegi-roozmareh.json';
import faHonarVarzesh from '@/data/crosswords/fa/honar-varzesh.json';

// Dot-to-dot clean vector shapes
import kidsShapesRaw from '@/data/dot-to-dot/kids.json';
import adultsShapesRaw from '@/data/dot-to-dot/adults.json';

const EN_THEMES = [
  enWorldTravel,
  enNatureWildlife,
  enFoodKitchen,
  enScienceSpace,
  enArtsCinema,
  enHistoryMyth,
  enEverydayLife,
  enGeneralKnowledge,
] as CrosswordThemeBank[];

const FA_THEMES = [
  faTabiatHeyvanat,
  faAshpaziGhaza,
  faJoghrafiaShahrha,
  faElmFaza,
  faAdabiatFarhang,
  faTarikhTamaddon,
  faZendegiRoozmareh,
  faHonarVarzesh,
] as CrosswordThemeBank[];

export const KIDS_DOT_SHAPES = kidsShapesRaw as DotShapeDefinition[];
export const ADULTS_DOT_SHAPES = adultsShapesRaw as DotShapeDefinition[];

export function getCrosswordThemes(lang: Language): CrosswordThemeBank[] {
  return lang === 'fa' ? FA_THEMES : EN_THEMES;
}

export function getCrosswordThemeById(
  lang: Language,
  themeId: string,
): CrosswordThemeBank | undefined {
  return getCrosswordThemes(lang).find((t) => t.id === themeId);
}

export function getDotShapes(ageGroup: AgeGroup): DotShapeDefinition[] {
  return ageGroup === 'kids' ? KIDS_DOT_SHAPES : ADULTS_DOT_SHAPES;
}

export function getDotShapeById(
  ageGroup: AgeGroup,
  shapeId: string,
): DotShapeDefinition | undefined {
  return getDotShapes(ageGroup).find((s) => s.id === shapeId);
}

export function getDataSummary() {
  const enWordCount = EN_THEMES.reduce((sum, t) => sum + t.entries.length, 0);
  const faWordCount = FA_THEMES.reduce((sum, t) => sum + t.entries.length, 0);
  return {
    enThemes: EN_THEMES.length,
    enWordCount,
    faThemes: FA_THEMES.length,
    faWordCount,
    kidsShapes: KIDS_DOT_SHAPES.length,
    adultsShapes: ADULTS_DOT_SHAPES.length,
    dataVersion: '2026.12',
  };
}
