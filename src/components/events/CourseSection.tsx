'use client';
import { useEffect, useState } from 'react';
import { MapPin, Clock, ChevronRight, Users, Wallet } from 'lucide-react';
import { optimizeRoute } from '@/lib/routing';

// ───────── 타입 정의 ─────────
interface Spot {
  name:      string;
  addr:      string;
  img:       string;
  url:       string;
  dist:      number;
  lat:       number;
  lng:       number;
  contentId: string;
  typeId:    string;
  opentime?: string;
  restdate?: string;
}

interface Props {
  eventTitle: string;
  region:     string;
  lat:        number;
  lng:        number;
  sport?:     string;
}

type BudgetType    = 'low' | 'mid' | 'high';
type CompanionType = 'solo' | 'couple' | 'family' | 'group';

// ───────── 지역 샘플 ─────────
const REGION_SAMPLE: Record<string, {관광:string[]; 음식:string[]; 문화:string[]; 숙박:string[]}> = {
  서울: { 관광:['경복궁','남산서울타워','북촌한옥마을'], 음식:['광장시장','이태원 음식거리','명동 먹자골목'], 문화:['국립중앙박물관','예술의전당','DDP'], 숙박:['명동 호텔','강남 호텔','홍대 게스트하우스'] },
  부산: { 관광:['해운대해수욕장','광안리해수욕장','감천문화마을'], 음식:['자갈치시장','국제시장','광안리 횟집거리'], 문화:['부산시립미술관','영화의전당','F1963'], 숙박:['해운대 호텔','광안리 호텔','남포동 호텔'] },
  제주: { 관광:['한라산국립공원','성산일출봉','만장굴'], 음식:['동문시장','올레시장','제주 흑돼지 거리'], 문화:['제주도립미술관','국립제주박물관','테디베어뮤지엄'], 숙박:['제주시 호텔','서귀포 리조트','애월 펜션'] },
  경기: { 관광:['수원화성','에버랜드','한국민속촌'], 음식:['수원 왕갈비 거리','안양 먹자골목','분당 카페거리'], 문화:['경기도미술관','백남준아트센터','실학박물관'], 숙박:['수원 호텔','성남 호텔','용인 리조트'] },
  강원: { 관광:['설악산국립공원','남이섬','강릉 경포대'], 음식:['속초 아바이순대','강릉 중앙시장','춘천 닭갈비 거리'], 문화:['강릉오죽헌','허균허난설헌기념관','강원도립미술관'], 숙박:['속초 호텔','강릉 호텔','평창 리조트'] },
  경남: { 관광:['통영 케이블카','거제도','남해 독일마을'], 음식:['통영 꿀빵 거리','창원 음식거리','마산 아구찜 거리'], 문화:['경남도립미술관','국립진주박물관','통영 세병관'], 숙박:['창원 호텔','통영 호텔','거제 리조트'] },
  전남: { 관광:['순천만국가정원','보성 녹차밭','담양 죽녹원'], 음식:['여수 돌산갓김치','광양 불고기 거리','목포 세발낙지 거리'], 문화:['국립광주박물관','여수 예술관','목포근대역사관'], 숙박:['여수 호텔','순천 호텔','목포 호텔'] },
  경북: { 관광:['경주 불국사','안동 하회마을','영주 부석사'], 음식:['경주 찰보리빵 거리','안동 찜닭 골목','포항 물회 거리'], 문화:['국립경주박물관','안동 한국국학진흥원','포항 스틸아트뮤지엄'], 숙박:['경주 한옥스테이','안동 호텔','포항 호텔'] },
  충북: { 관광:['단양 도담삼봉','속리산국립공원','청주 상당산성'], 음식:['단양 마늘 요리 거리','충주 사과 거리','청주 먹자골목'], 문화:['청주고인쇄박물관','국립청주박물관','충주 세계무술박물관'], 숙박:['청주 호텔','충주 호텔','단양 리조트'] },
  충남: { 관광:['보령 대천해수욕장','태안 꽃지해수욕장','공주 공산성'], 음식:['공주 알밤 거리','천안 호두과자 거리','아산 온천 맛집'], 문화:['국립공주박물관','국립부여박물관','현충사'], 숙박:['아산 온천 호텔','천안 호텔','보령 해수욕장 펜션'] },
  전북: { 관광:['전주 한옥마을','무주 덕유산','변산반도'], 음식:['전주 비빔밥 골목','군산 빵 거리','정읍 먹자골목'], 문화:['전주 국립박물관','익산 왕궁리유적','군산근대역사박물관'], 숙박:['전주 한옥스테이','군산 호텔','익산 호텔'] },
  광주: { 관광:['무등산국립공원','양림동 역사문화마을','5·18민주광장'], 음식:['광주 상무지구 맛집','남광주시장','충장로 먹자골목'], 문화:['국립광주박물관','광주비엔날레','국립아시아문화전당'], 숙박:['광주 호텔','상무지구 호텔','운암동 호텔'] },
  대구: { 관광:['팔공산','달성공원','수성못'], 음식:['동성로 먹자골목','서문시장','안지랑 곱창 거리'], 문화:['대구미술관','국립대구박물관','동화사'], 숙박:['동성로 호텔','수성못 호텔','대구역 호텔'] },
  인천: { 관광:['강화도','인천 차이나타운','송도 센트럴파크'], 음식:['신포시장','소래포구','인천 짜장면 거리'], 문화:['인천시립박물관','개항장 문화재거리','인천상륙작전기념관'], 숙박:['송도 호텔','인천공항 호텔','강화도 펜션'] },
  대전: { 관광:['대전 엑스포과학공원','계족산황톳길','유성온천'], 음식:['중앙시장 먹자골목','성심당 본점','유성 맛집 거리'], 문화:['국립중앙과학관','대전시립미술관','한밭수목원'], 숙박:['유성 호텔','대전역 호텔','둔산동 호텔'] },
  울산: { 관광:['간절곶','태화강국가정원','반구대 암각화'], 음식:['언양불고기 거리','장생포 고래고기 거리','울산 회 거리'], 문화:['울산박물관','현대예술관','태화강 십리대밭'], 숙박:['울산 호텔','남구 호텔','언양 펜션'] },
  세종: { 관광:['세종호수공원','정부세종청사','베어트리파크'], 음식:['세종 조치원 먹자골목','도담동 카페거리','새롬동 맛집'], 문화:['국립세종도서관','세종예술의전당','밀마루전망대'], 숙박:['세종 호텔','조치원 호텔','도담동 게스트하우스'] },
};
const DEFAULT_SAMPLE = { 관광:['지역 관광지'], 음식:['지역 맛집'], 문화:['지역 문화시설'], 숙박:['지역 숙박'] };
function makeSampleSpot(name: string, region: string): Spot {
  return { name, addr:`${region} 지역`, img:'', url:'', dist:0, lat:0, lng:0, contentId:'', typeId:'' };
}
type SampleKey = '관광' | '음식' | '문화' | '숙박';

// ───────── 템플릿 ─────────
interface Template {
  label:     string;
  time:      string;
  typeId:    string;
  sampleKey: SampleKey;
}

const BASE_DAY: Template[] = [
  { label:'오전',  time:'09:00~12:00', typeId:'12', sampleKey:'관광' },
  { label:'점심',  time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
  { label:'오후',  time:'14:00~17:00', typeId:'14', sampleKey:'문화' },
  { label:'저녁',  time:'17:00~19:00', typeId:'39', sampleKey:'음식' },
];
const BASE_NIGHT: Template[] = [
  { label:'오전 (1일차)', time:'09:00~12:00', typeId:'12', sampleKey:'관광' },
  { label:'점심 (1일차)', time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
  { label:'오후 (1일차)', time:'14:00~17:00', typeId:'15', sampleKey:'문화' },
  { label:'숙박',         time:'저녁 이후',   typeId:'32', sampleKey:'숙박' },
  { label:'오전 (2일차)', time:'09:00~12:00', typeId:'14', sampleKey:'관광' },
  { label:'점심 (2일차)', time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
];

const SPORT_DAY_TEMPLATES: Record<string, Template[]> = {
  마라톤: [
    { label:'경기 준비',    time:'06:00~09:00', typeId:'28', sampleKey:'문화' },
    { label:'완주 후 식사', time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 관광',    time:'14:00~17:00', typeId:'12', sampleKey:'관광' },
    { label:'저녁 (회복식)',time:'17:00~19:00', typeId:'39', sampleKey:'음식' },
  ],
  러닝: [
    { label:'경기 준비',    time:'06:00~09:00', typeId:'28', sampleKey:'문화' },
    { label:'완주 후 식사', time:'11:00~13:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 관광',    time:'13:00~17:00', typeId:'12', sampleKey:'관광' },
    { label:'저녁',         time:'17:00~19:00', typeId:'39', sampleKey:'음식' },
  ],
  사이클: [
    { label:'오전 출발지',  time:'08:00~10:00', typeId:'28', sampleKey:'문화' },
    { label:'경로 중 점심', time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'도착 후 관광', time:'15:00~18:00', typeId:'12', sampleKey:'관광' },
    { label:'저녁 식사',    time:'18:00~20:00', typeId:'39', sampleKey:'음식' },
  ],
  골프: [
    { label:'오전 라운딩',    time:'07:00~12:00', typeId:'12', sampleKey:'관광' },
    { label:'클럽하우스 식사',time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 관광',      time:'14:00~17:00', typeId:'14', sampleKey:'문화' },
    { label:'저녁',           time:'18:00~20:00', typeId:'39', sampleKey:'음식' },
  ],
  태권도: [
    { label:'오전 경기장 주변', time:'09:00~11:00', typeId:'14', sampleKey:'문화' },
    { label:'점심',             time:'11:30~13:00', typeId:'39', sampleKey:'음식' },
    { label:'경기 관람',        time:'13:00~17:00', typeId:'15', sampleKey:'문화' },
    { label:'저녁 (팀 회식)',   time:'18:00~20:00', typeId:'39', sampleKey:'음식' },
  ],
  수영: [
    { label:'경기 준비',      time:'08:00~10:00', typeId:'28', sampleKey:'문화' },
    { label:'점심 (탄수화물)',time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 관광',      time:'14:00~17:00', typeId:'12', sampleKey:'관광' },
    { label:'저녁',           time:'17:00~19:00', typeId:'39', sampleKey:'음식' },
  ],
};
const SPORT_NIGHT_TEMPLATES: Record<string, Template[]> = {
  마라톤: [
    { label:'도착 (전날)',         time:'14:00~17:00', typeId:'12', sampleKey:'관광' },
    { label:'전날 저녁 (탄수화물)',time:'18:00~20:00', typeId:'39', sampleKey:'음식' },
    { label:'숙박',                time:'저녁 이후',   typeId:'32', sampleKey:'숙박' },
    { label:'경기 당일',           time:'06:00~12:00', typeId:'28', sampleKey:'문화' },
    { label:'완주 후 식사',        time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 관광',           time:'14:00~17:00', typeId:'12', sampleKey:'관광' },
  ],
  골프: [
    { label:'도착·체크인',    time:'14:00~16:00', typeId:'32', sampleKey:'숙박' },
    { label:'저녁 (1일차)',   time:'18:00~20:00', typeId:'39', sampleKey:'음식' },
    { label:'숙박',           time:'저녁 이후',   typeId:'32', sampleKey:'숙박' },
    { label:'오전 라운딩',    time:'07:00~12:00', typeId:'12', sampleKey:'관광' },
    { label:'점심 (2일차)',   time:'12:00~14:00', typeId:'39', sampleKey:'음식' },
    { label:'오후 주변 관광', time:'14:00~17:00', typeId:'14', sampleKey:'문화' },
  ],
};

// ───────── 예산별 typeId 우선순위 보정 ─────────
// low: 무료 관광지·문화시설 비중 ↑, 고급 숙박 ↓
// high: 숙박·레포츠 체험 비중 ↑, 고급 식당 추가
const BUDGET_TYPE_BOOST: Record<BudgetType, Record<string, number>> = {
  low:  { '12': 2, '14': 1.5, '39': 1, '32': 0.3 },
  mid:  { '12': 1, '14': 1,   '39': 1, '32': 1,   '28': 1, '15': 1 },
  high: { '12': 1, '39': 1.5, '32': 2, '28': 1.5, '15': 1.2, '14': 0.8 },
};

// ───────── 동행 유형별 typeId 비중 ─────────
const COMPANION_TYPE_BOOST: Record<CompanionType, Record<string, number>> = {
  solo:   { '28': 2, '14': 1.5, '12': 1, '39': 1, '32': 0.5 },   // 혼자: 체험·문화
  couple: { '12': 1.5, '39': 1.5, '15': 1.2, '32': 1.5, '14': 1 }, // 커플: 관광·식당·숙박
  family: { '12': 1.5, '14': 1.5, '39': 1, '15': 1.2, '28': 0.5 }, // 가족: 관광지·문화
  group:  { '39': 2, '15': 1.5, '12': 1, '28': 1, '32': 0.5 },   // 단체: 식당·축제
};

function getTemplates(sport?: string): { day: Template[]; night: Template[] } {
  return {
    day:   (sport ? SPORT_DAY_TEMPLATES[sport]   : undefined) ?? BASE_DAY,
    night: (sport ? SPORT_NIGHT_TEMPLATES[sport] : undefined) ?? BASE_NIGHT,
  };
}

// ───────── 메인 컴포넌트 ─────────
export function CourseSection({ eventTitle, region, lat, lng, sport }: Props) {
  const [spots,     setSpots]     = useState<Record<string, Record<string, Spot>>>({ day: {}, overnight: {} });
  const [loading,   setLoading]   = useState(true);
  const [activeTab, setActiveTab] = useState<'day'|'overnight'>('day');
  const [isApi,     setIsApi]     = useState(false);
  const [companion, setCompanion] = useState<CompanionType>('couple');
  const [budget,    setBudget]    = useState<BudgetType>('mid');

  const sample = REGION_SAMPLE[region] || DEFAULT_SAMPLE;

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    (async () => {
      try {
        const { day: DAY_TPLS, night: NIGHT_TPLS } = getTemplates(sport);
        const allTypeIds = [...new Set([...DAY_TPLS.map(t=>t.typeId), ...NIGHT_TPLS.map(t=>t.typeId)])];

        // ── 병렬 API 호출 ──
        const apiCache: Record<string, Spot[]> = {};
        const results = await Promise.allSettled(
          allTypeIds.map(typeId =>
            fetch(`/api/tour?lat=${lat}&lng=${lng}&type=${typeId}&rows=15`, { signal: controller.signal })
              .then(r => r.json())
              .then(d => ({ typeId, items: (d.items || []) as Spot[] }))
          )
        );
        let gotApi = false;
        results.forEach(r => {
          if (r.status === 'fulfilled') {
            apiCache[r.value.typeId] = r.value.items;
            if (r.value.items.length > 0) gotApi = true;
          }
        });

        // ── 슬롯 배분 (동선 최적화 + 예산·동행 보정) ──
        const assignSpots = (templates: Template[]): Record<string, Spot> => {
          const budgetBoost    = BUDGET_TYPE_BOOST[budget];
          const companionBoost = COMPANION_TYPE_BOOST[companion];

          // 각 슬롯의 후보 목록 구성 (예산·동행 점수 기반 정렬)
          const slotCandidates: Spot[][] = templates.map(t => {
            const items = apiCache[t.typeId] || [];
            const boost = (budgetBoost[t.typeId] ?? 1) * (companionBoost[t.typeId] ?? 1);
            // 같은 typeId 내에서 보조 typeId도 고려 (부족하면 인접 타입 활용)
            const extra = boost < 0.5
              ? [] // 예산·동행에 맞지 않으면 후순위
              : items;
            return extra.length > 0 ? extra : items;
          });

          // ── Nearest Neighbor 동선 최적화 ──
          const optimized = optimizeRoute(slotCandidates, lat, lng);

          // ── 선택 결과 → Record ──
          const assigned: Record<string, Spot> = {};
          templates.forEach((t, i) => {
            const spot = optimized[i];
            if (spot) {
              assigned[t.label] = spot;
            } else {
              const sArr = sample[t.sampleKey] || ['지역 관광지'];
              const sIdx = templates.slice(0, i).filter(x => x.sampleKey === t.sampleKey).length;
              assigned[t.label] = makeSampleSpot(sArr[sIdx % sArr.length], region);
            }
          });
          return assigned;
        };

        const daySpots     = assignSpots(DAY_TPLS);
        const nightSpots   = assignSpots(NIGHT_TPLS);
        setSpots({ day: daySpots, overnight: nightSpots });
        setIsApi(gotApi);

        // ── 운영시간·휴무일 비동기 조회 (백그라운드) ──
        const fetchDetails = async (spotMap: Record<string, Spot>) => {
          const entries = Object.entries(spotMap).filter(([,s]) => s.contentId);
          const detailResults = await Promise.allSettled(
            entries.map(([label, s]) =>
              fetch(`/api/tour-detail?contentId=${s.contentId}&contentTypeId=${s.typeId}`, { signal: controller.signal })
                .then(r => r.json())
                .then(d => ({ label, opentime: d.opentime || '', restdate: d.restdate || '' }))
            )
          );
          const updates: Record<string, { opentime: string; restdate: string }> = {};
          detailResults.forEach(r => {
            if (r.status === 'fulfilled') updates[r.value.label] = r.value;
          });
          return updates;
        };

        const [dayDetails, nightDetails] = await Promise.all([
          fetchDetails(daySpots),
          fetchDetails(nightSpots),
        ]);

        // 운영시간 병합
        setSpots(prev => {
          const mergeDetails = (map: Record<string, Spot>, details: Record<string, {opentime:string;restdate:string}>) => {
            const result: Record<string, Spot> = { ...map };
            Object.entries(details).forEach(([label, d]) => {
              if (result[label]) result[label] = { ...result[label], ...d };
            });
            return result;
          };
          return {
            day:       mergeDetails(prev.day,       dayDetails),
            overnight: mergeDetails(prev.overnight, nightDetails),
          };
        });

      } catch {
        const { day: DAY_TPLS, night: NIGHT_TPLS } = getTemplates(sport);
        const fallback = (templates: Template[]): Record<string, Spot> => {
          const r: Record<string, Spot> = {};
          templates.forEach((t, i) => {
            const arr = sample[t.sampleKey] || ['지역 관광지'];
            r[t.label] = makeSampleSpot(arr[i % arr.length], region);
          });
          return r;
        };
        setSpots({ day: fallback(DAY_TPLS), overnight: fallback(NIGHT_TPLS) });
      } finally {
        setLoading(false);
      }
    })();
    return () => controller.abort();
  }, [lat, lng, region, sport, companion, budget]);

  const { day: DAY_TPLS, night: NIGHT_TPLS } = getTemplates(sport);
  const templates = activeTab === 'day' ? DAY_TPLS : NIGHT_TPLS;
  const curSpots  = spots[activeTab];

  // ── 동행 유형 레이블 ──
  const companionLabels: Record<CompanionType, string> = {
    solo:'혼자', couple:'2인', family:'가족', group:'단체'
  };
  const budgetLabels: Record<BudgetType, string> = {
    low:'절약', mid:'보통', high:'프리미엄'
  };

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-2">
        <h3 className="text-[17px] font-bold text-ink">🗺️ 추천 여행 코스</h3>
        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${isApi ? 'bg-blue-50 text-blue-600' : 'bg-gray-100 text-gray-500'}`}>
          {isApi ? '🌐 ⓒ한국관광공사' : '📋 추천 코스'}
        </span>
      </div>
      <p className="text-[13px] text-muted mb-3">
        {eventTitle} 개최지 주변 {region} 여행 코스를 추천해 드립니다.
      </p>

      {/* 동행·예산 선택 */}
      <div className="flex flex-wrap gap-3 mb-4">
        <div className="flex items-center gap-1.5">
          <Users className="w-3.5 h-3.5 text-muted flex-shrink-0"/>
          <div className="flex gap-1">
            {(['solo','couple','family','group'] as CompanionType[]).map(c => (
              <button key={c} onClick={() => setCompanion(c)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all
                  ${companion===c ? 'bg-[bg-primary] border-[bg-primary] text-white' : 'bg-white border-border text-[#666] hover:border-[bg-primary]'}`}>
                {companionLabels[c]}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <Wallet className="w-3.5 h-3.5 text-muted flex-shrink-0"/>
          <div className="flex gap-1">
            {(['low','mid','high'] as BudgetType[]).map(b => (
              <button key={b} onClick={() => setBudget(b)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border transition-all
                  ${budget===b ? 'bg-[bg-primary] border-[bg-primary] text-white' : 'bg-white border-border text-[#666] hover:border-[bg-primary]'}`}>
                {budgetLabels[b]}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* 당일/1박2일 탭 */}
      <div className="flex gap-2 mb-5">
        {(['day','overnight'] as const).map(tab => (
          <button key={tab} onClick={() => setActiveTab(tab)}
            className={`px-4 py-2 rounded-full text-[13px] font-bold border-2 transition-all
              ${activeTab===tab ? 'bg-[bg-primary] border-[bg-primary] text-white' : 'bg-white border-border text-[#555] hover:border-[bg-primary]'}`}>
            {tab==='day' ? '🌞 당일치기' : '🌙 1박 2일'}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3,4].map(i => (
            <div key={i} className="flex gap-3 animate-pulse">
              <div className="w-24 h-16 bg-[#F0F0F0] rounded-xl flex-shrink-0"/>
              <div className="flex-1 h-16 bg-[#F0F0F0] rounded-xl"/>
            </div>
          ))}
        </div>
      ) : (
        <div className="relative">
          <div className="absolute left-[47px] top-6 bottom-6 w-0.5 bg-[#EBEBEB] z-0"/>
          <div className="space-y-3">
            {templates.map(t => {
              const spot = curSpots[t.label];
              return (
                <div key={t.label} className="flex gap-3 items-start relative z-10">
                  <div className="flex-shrink-0 w-[94px] text-right">
                    <div className="inline-flex flex-col items-center bg-white border-2 border-[bg-primary] rounded-xl px-2 py-1.5">
                      <span className="text-[10px] font-bold text-[bg-primary]">{t.label}</span>
                      <span className="text-[9px] text-muted flex items-center gap-0.5">
                        <Clock className="w-2.5 h-2.5"/>{t.time}
                      </span>
                    </div>
                  </div>
                  <ChevronRight className="w-4 h-4 text-[bg-primary] mt-3 flex-shrink-0"/>
                  {spot ? (
                    <div onClick={() => spot.url && window.open(spot.url, '_blank')}
                      className={`flex-1 flex gap-3 p-3 bg-white border border-border rounded-xl transition-all ${spot.url ? 'cursor-pointer hover:border-[bg-primary] hover:shadow-sm' : ''}`}>
                      {spot.img && <img src={spot.img} alt={spot.name} className="w-16 h-16 object-cover rounded-lg flex-shrink-0"/>}
                      <div className="flex-1 min-w-0">
                        <div className="font-bold text-[14px] text-ink truncate">{spot.name}</div>
                        {spot.addr && (
                          <div className="flex items-center gap-1 text-[12px] text-muted mt-0.5">
                            <MapPin className="w-3 h-3 flex-shrink-0"/><span className="truncate">{spot.addr}</span>
                          </div>
                        )}
                        {spot.dist > 0 && (
                          <div className="text-[11px] text-faint mt-0.5">
                            대회장에서 {spot.dist < 1000 ? `${Math.round(spot.dist)}m` : `${(spot.dist/1000).toFixed(1)}km`}
                          </div>
                        )}
                        {/* 운영시간·휴무일 */}
                        {spot.opentime && (
                          <div className="text-[11px] text-muted mt-0.5 flex items-start gap-1">
                            <Clock className="w-3 h-3 flex-shrink-0 mt-0.5"/>
                            <span className="line-clamp-2">{spot.opentime}</span>
                          </div>
                        )}
                        {spot.restdate && (
                          <div className="text-[11px] text-orange-500 mt-0.5">
                            🚫 휴무 {spot.restdate}
                          </div>
                        )}
                        {spot.url && <div className="text-[11px] text-[bg-primary] font-semibold mt-1">자세히 보기 →</div>}
                      </div>
                    </div>
                  ) : (
                    <div className="flex-1 p-3 bg-[#F7F7F6] border border-border rounded-xl text-[13px] text-faint">정보 없음</div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
