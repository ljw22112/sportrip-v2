/**
 * 사용자 선호 학습 — localStorage 기반
 * AI 여행 코스 프롬프트에 주입하여 개인화된 추천을 제공합니다.
 */

export interface UserPrefs {
  diet: 'none' | 'vegetarian' | 'vegan' | 'halal' | 'glutenfree';
  style: 'active' | 'relaxed' | 'cultural' | 'foodie';
  budget: 'low' | 'mid' | 'high';
  accommodation: 'hotel' | 'motel' | 'guesthouse' | 'pension' | 'any';
  avoidCrowds: boolean;
  preferIndoor: boolean;
  lastUpdated: string;   // ISO date
}

const KEY = 'sportrip_userprefs_v1';

export const DEFAULT_PREFS: UserPrefs = {
  diet: 'none',
  style: 'active',
  budget: 'mid',
  accommodation: 'any',
  avoidCrowds: false,
  preferIndoor: false,
  lastUpdated: '',
};

export function loadPrefs(): UserPrefs {
  if (typeof window === 'undefined') return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULT_PREFS };
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULT_PREFS };
  }
}

export function savePrefs(prefs: Partial<UserPrefs>): UserPrefs {
  const current = loadPrefs();
  const next: UserPrefs = {
    ...current,
    ...prefs,
    lastUpdated: new Date().toISOString(),
  };
  if (typeof window !== 'undefined') {
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch { /* storage full */ }
  }
  return next;
}

export function clearPrefs(): void {
  if (typeof window !== 'undefined') localStorage.removeItem(KEY);
}

/** AI 프롬프트에 삽입할 텍스트를 생성합니다 */
export function prefsToPrompt(prefs: UserPrefs): string {
  const lines: string[] = [];

  if (prefs.diet !== 'none') {
    const labels: Record<string, string> = {
      vegetarian: '채식주의자 (육류 제외)',
      vegan: '완전 채식 (동물성 식품 전부 제외)',
      halal: '할랄 식품만 가능',
      glutenfree: '글루텐 프리 식단',
    };
    lines.push(`식이 제한: ${labels[prefs.diet]}`);
  }

  const styleLabels: Record<string, string> = {
    active: '활동적인 여행 (스포츠·레포츠 선호)',
    relaxed: '여유로운 여행 (카페·산책 중심)',
    cultural: '문화·역사 탐방 중심',
    foodie: '맛집 탐방 중심',
  };
  lines.push(`여행 스타일: ${styleLabels[prefs.style]}`);

  if (prefs.avoidCrowds) lines.push('혼잡한 관광지 최대한 피해줘');
  if (prefs.preferIndoor) lines.push('실내 활동 위주로 구성해줘');

  if (prefs.accommodation !== 'any') {
    const accLabels: Record<string, string> = {
      hotel: '호텔',
      motel: '모텔',
      guesthouse: '게스트하우스',
      pension: '펜션',
    };
    lines.push(`숙박 선호: ${accLabels[prefs.accommodation]}`);
  }

  return lines.length > 0
    ? `\n[사용자 개인 선호]\n${lines.map(l => `- ${l}`).join('\n')}\n`
    : '';
}
