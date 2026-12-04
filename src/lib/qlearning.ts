/**
 * Q-Learning 기반 맞춤 관광코스 추천
 * - 상태: 동반유형 × 코스타입(activity/food/attraction)
 * - 행동: 특정 코스 스팟 선택
 * - 보상: 클릭=+1, 즐겨찾기=+3, 공유=+2, 무시=-0.1
 */

export type SpotType = 'activity' | 'food' | 'attraction' | 'festival';
export type CompanionType = 'solo' | 'couple' | 'family' | 'friend' | 'senior';

export interface QState {
  qtable: Record<string, number>;       // "companion:spotType:spotName" → Q값
  visitCount: Record<string, number>;   // 방문 횟수
  companion: CompanionType;
  totalReward: number;
  epsilon: number;                      // 탐색률 (이용할수록 낮아짐)
}

const ALPHA = 0.3;   // 학습률
const GAMMA = 0.9;   // 할인율
const EPSILON_DECAY = 0.98;

export function initQState(): QState {
  return { qtable: {}, visitCount: {}, companion: 'solo', totalReward: 0, epsilon: 0.8 };
}

export function loadQState(): QState {
  if (typeof window === 'undefined') return initQState();
  try {
    const s = localStorage.getItem('sportrip_qstate');
    return s ? JSON.parse(s) : initQState();
  } catch { return initQState(); }
}

export function saveQState(state: QState) {
  if (typeof window === 'undefined') return;
  localStorage.setItem('sportrip_qstate', JSON.stringify(state));
}

function qKey(companion: CompanionType, type: SpotType, name: string) {
  return `${companion}:${type}:${name.slice(0, 10)}`;
}

export function updateQ(state: QState, type: SpotType, name: string, reward: number): QState {
  const key = qKey(state.companion, type, name);
  const current = state.qtable[key] ?? 0;
  const newQ = current + ALPHA * (reward + GAMMA * current - current);
  const newEpsilon = Math.max(0.1, state.epsilon * EPSILON_DECAY);
  const newState = {
    ...state,
    qtable: { ...state.qtable, [key]: newQ },
    visitCount: { ...state.visitCount, [key]: (state.visitCount[key] ?? 0) + 1 },
    totalReward: state.totalReward + reward,
    epsilon: newEpsilon,
  };
  saveQState(newState);
  return newState;
}

export function getQScore(state: QState, type: SpotType, name: string): number {
  return state.qtable[qKey(state.companion, type, name)] ?? 0;
}

// 동반유형별 기본 가중치 (Q-Learning 없을 때 초기 편향)
const COMPANION_BIAS: Record<CompanionType, Record<SpotType, number>> = {
  solo:   { activity: 1.2, food: 1.0, attraction: 1.1, festival: 0.8 },
  couple: { activity: 0.9, food: 1.2, attraction: 1.2, festival: 1.3 },
  family: { activity: 1.3, food: 1.3, attraction: 0.9, festival: 1.2 },
  friend: { activity: 1.4, food: 1.3, attraction: 0.7, festival: 1.1 },
  senior: { activity: 0.5, food: 1.0, attraction: 1.5, festival: 0.9 },
};

/**
 * 종목별 추천 SpotType 가중치
 * 대회 종목 특성에 맞는 여행지 유형을 우선 노출
 */
export const SPORT_BIAS: Record<string, Partial<Record<SpotType, number>>> = {
  마라톤:   { activity: 0.6, attraction: 0.2, food: 0.4 },
  러닝:    { activity: 0.6, attraction: 0.2, food: 0.3 },
  사이클:   { activity: 0.7, attraction: 0.3 },
  수영:    { activity: 0.5, attraction: 0.3, festival: 0.2 },
  축구:    { activity: 0.3, food: 0.4, festival: 0.5 },
  야구:    { food: 0.4, festival: 0.5, attraction: 0.1 },
  농구:    { food: 0.3, activity: 0.3, festival: 0.3 },
  배구:    { food: 0.3, activity: 0.3, festival: 0.3 },
  배드민턴:  { activity: 0.4, food: 0.3, attraction: 0.2 },
  태권도:   { attraction: 0.5, activity: 0.3, festival: 0.3 },
  유도:    { attraction: 0.5, activity: 0.3 },
  골프:    { attraction: 0.6, food: 0.3 },
  테니스:   { activity: 0.4, attraction: 0.3, food: 0.3 },
  종합:    { festival: 0.5, attraction: 0.4, food: 0.3 },
  기타:    { attraction: 0.3, food: 0.3, festival: 0.2 },
};

/**
 * 종목별 TourAPI contentTypeId 우선순위
 * 대회 성격에 맞는 카테고리를 먼저 조회
 */
export const SPORT_CONTENT_PRIORITY: Record<string, string[]> = {
  마라톤:  ['39', '12', '14', '15', '32'],  // 음식점·관광지·문화·축제·숙박
  러닝:   ['39', '12', '14', '15', '32'],
  사이클:  ['28', '12', '39', '15', '32'],  // 레포츠 우선
  수영:   ['28', '12', '39', '15', '32'],
  축구:   ['39', '15', '12', '14', '32'],
  야구:   ['39', '15', '12', '14', '32'],
  농구:   ['39', '15', '14', '12', '32'],
  배구:   ['39', '15', '14', '12', '32'],
  배드민턴: ['39', '14', '12', '15', '32'],
  태권도:  ['12', '14', '39', '15', '32'],  // 역사·문화 우선
  유도:   ['12', '14', '39', '15', '32'],
  골프:   ['12', '32', '39', '14', '15'],  // 관광지·숙박 우선
  테니스:  ['12', '39', '14', '15', '32'],
  종합:   ['15', '12', '39', '14', '32'],  // 축제 우선
  기타:   ['12', '39', '14', '15', '32'],
};

export function rankSpots<T extends { type: SpotType; name: string }>(
  spots: T[], state: QState, sport?: string
): T[] {
  const companionBias = COMPANION_BIAS[state.companion];
  const sportBias = sport ? (SPORT_BIAS[sport] ?? {}) : {};
  return [...spots].sort((a, b) => {
    const baseA = (companionBias[a.type] ?? 1) + (sportBias[a.type] ?? 0);
    const baseB = (companionBias[b.type] ?? 1) + (sportBias[b.type] ?? 0);
    const qa = getQScore(state, a.type, a.name) + baseA;
    const qb = getQScore(state, b.type, b.name) + baseB;
    return qb - qa;
  });
}

/** 종목에 맞는 TourAPI 콘텐츠 타입 우선순위 반환 */
export function getSportContentPriority(sport: string): string[] {
  return SPORT_CONTENT_PRIORITY[sport] ?? SPORT_CONTENT_PRIORITY['기타'];
}
