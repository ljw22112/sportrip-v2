'use client';
import { useState, useRef } from 'react';
import { Sparkles, Clock, Lightbulb, ChevronDown, ChevronUp, RefreshCw,
         Wallet, Users, Trophy, UtensilsCrossed, CalendarClock, ExternalLink,
         MessageCircle, Send, CheckCircle } from 'lucide-react';
import { RouteMap, RouteDay } from '@/components/events/RouteMap';
import { PrefsPanel } from '@/components/events/PrefsPanel';
import { loadPrefs, prefsToPrompt, UserPrefs } from '@/lib/userPrefs';

// ───────── 타입 ─────────
interface Place {
  name: string; reason: string; duration: string; tip: string; type: string;
  opentime?: string; lat?: number | null; lng?: number | null;
  menu?: string | null; best_time?: string | null;
}
interface DayPlan { label: string; time: string; places: Place[] }
interface BudgetBreakdown { 숙박:string; 식사:string; 교통:string; '관광·체험':string }
interface LocalFood { dish:string; desc:string; where:string; menu_tip:string }
interface Course {
  intro: string; role_tip?: string; days: DayPlan[];
  budget?: { total:string; per_person:string; breakdown:BudgetBreakdown };
  sport_tip?: string; tip: string; local_food?: LocalFood;
}
interface WeatherForecast {
  date:string; label:string; text:string; icon:string;
  indoor:boolean; temp_max:number; temp_min:number; precip:number;
}
interface NearbySpot {
  name:string; addr:string; type:string; opentime?:string; dist?:number;
  lat?:number; lng?:number; contentId?:string; typeId?:string;
  reservationUrl?:string; firstMenu?:string;
}

interface Props {
  eventTitle:string; region:string; venue:string;
  date:string; sport:string; lat:number; lng:number;
}

type RoleType      = 'player'|'cheerer'|'audience'|'traveler';
type CompanionType = 'solo'|'couple'|'family'|'group';
type BudgetType    = 'low'|'mid'|'high';

// ───────── 상수 ─────────
const TYPE_ICON: Record<string,string> = {
  관광지:'🏛️', 음식점:'🍽️', 숙박:'🏨', 카페:'☕', 레포츠:'🏃', 산책:'🚶', 기타:'📍'
};
const DAY_COLORS = ['#1A7A54','#1565C0','#7B1FA2'];

const ROLE_OPTIONS = [
  { key:'player'  as RoleType, icon:'🏅', label:'선수·참가자', desc:'컨디션 최우선 코스' },
  { key:'cheerer' as RoleType, icon:'📣', label:'응원단',      desc:'응원·단체 동선'    },
  { key:'audience'as RoleType, icon:'👀', label:'관람객',      desc:'경기+관광 균형'    },
  { key:'traveler'as RoleType, icon:'🗺️', label:'여행객',      desc:'지역 관광 위주'    },
];
const COMPANION_OPTIONS = [
  { key:'solo'  as CompanionType, icon:'🙋', label:'혼자' },
  { key:'couple'as CompanionType, icon:'👫', label:'2인'  },
  { key:'family'as CompanionType, icon:'👨‍👩‍👧', label:'가족' },
  { key:'group' as CompanionType, icon:'👥', label:'단체' },
];
const BUDGET_OPTIONS = [
  { key:'low' as BudgetType, icon:'💰', label:'절약',     sub:'3~5만/일'  },
  { key:'mid' as BudgetType, icon:'💳', label:'보통',     sub:'7~12만/일' },
  { key:'high'as BudgetType, icon:'💎', label:'프리미엄', sub:'15만+/일'  },
];

// ───────── 예약 URL 생성 ─────────
function buildReservationLinks(name: string, reservationUrl?: string) {
  const enc = encodeURIComponent(name);
  return {
    official:   reservationUrl || '',
    naver:      `https://map.naver.com/p/search/${enc}`,
    catchtable: `https://app.catchtable.co.kr/ct/search?keyword=${enc}`,
    tablelink:  `https://www.tablelink.co.kr/search?searchWord=${enc}`,
  };
}

// ───────── 메인 컴포넌트 ─────────
export function AICourseSection({ eventTitle, region, venue, date, sport, lat, lng }: Props) {
  const [course,    setCourse]    = useState<Course|null>(null);
  const [loading,   setLoading]   = useState(false);
  const [error,     setError]     = useState('');
  const [openDay,   setOpenDay]   = useState<number|null>(0);
  const [generated, setGenerated] = useState(false);
  const [usedModel, setUsedModel] = useState('');
  const [forecasts, setForecasts] = useState<WeatherForecast[]>([]);
  const [showMap,   setShowMap]   = useState(true);
  const [reserveOpen, setReserveOpen] = useState<string|null>(null); // 예약 팝업 place명

  const [role,      setRole]      = useState<RoleType>('audience');
  const [companion, setCompanion] = useState<CompanionType>('couple');
  const [headcount, setHeadcount] = useState(2);
  const [budget,    setBudget]    = useState<BudgetType>('mid');

  // 사용자 선호
  const [userPrefs,  setUserPrefs]  = useState<UserPrefs|null>(null);

  // 채팅 수정
  const [chatMsg,    setChatMsg]    = useState('');
  const [chatLoading,setChatLoading]= useState(false);
  const [changeSummary,setChangeSummary] = useState('');
  const chatRef = useRef<HTMLTextAreaElement>(null);

  const generate = async () => {
    setLoading(true); setError('');
    try {
      let nearbySpots: NearbySpot[] = [];
      let fetchedForecasts: WeatherForecast[] = [];

      // ── TourAPI + 날씨 병렬 ──
      await Promise.allSettled([
        (async () => {
          try {
            const types = [{id:'12',label:'관광지'},{id:'39',label:'음식점'},{id:'32',label:'숙박'},{id:'28',label:'레포츠'}];
            const results = await Promise.allSettled(
              types.map(t => fetch(`/api/tour?lat=${lat}&lng=${lng}&type=${t.id}&rows=4`)
                .then(r=>r.json()).then(d=>({ label:t.label, items:d.items||[] })))
            );
            const rawSpots: any[] = [];
            results.forEach(r => {
              if (r.status==='fulfilled')
                r.value.items.slice(0,3).forEach((it:any) =>
                  rawSpots.push({ name:it.name, addr:it.addr, type:r.value.label,
                    dist:it.dist, contentId:it.contentId, typeId:it.typeId, lat:it.lat, lng:it.lng }));
            });
            // 운영시간 + 예약 URL + 대표메뉴 병렬 조회
            const detailResults = await Promise.allSettled(
              rawSpots.map(s => s.contentId
                ? fetch(`/api/tour-detail?contentId=${s.contentId}&contentTypeId=${s.typeId}`)
                    .then(r=>r.json())
                    .then(d=>({ ...s, opentime:d.opentime||'', reservationUrl:d.reservationUrl||'', firstMenu:d.firstMenu||'' }))
                : Promise.resolve({ ...s, opentime:'', reservationUrl:'', firstMenu:'' })
              )
            );
            detailResults.forEach(r => { if (r.status==='fulfilled') nearbySpots.push(r.value); });
          } catch {}
        })(),
        (async () => {
          try {
            const r = await fetch(`/api/weather?lat=${lat}&lng=${lng}&date=${date}`);
            const d = await r.json();
            if (d.forecasts?.length) { fetchedForecasts=d.forecasts; setForecasts(d.forecasts); }
          } catch {}
        })(),
      ]);

      const prefs = userPrefs ?? loadPrefs();
      const userPrefsPrompt = prefsToPrompt(prefs);
      const res = await fetch('/api/ai-course', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body: JSON.stringify({ eventTitle, region, venue, date, sport,
          nearbySpots, forecasts:fetchedForecasts, role, companion, headcount, budget,
          userPrefsPrompt }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error||'AI 응답 오류');
      setCourse(data.course); setUsedModel(data.model||'');
      setGenerated(true); setOpenDay(0);
    } catch { setError('코스 생성 중 오류가 발생했어요. 다시 시도해주세요.'); }
    finally { setLoading(false); }
  };

  const refine = async () => {
    if (!course || !chatMsg.trim() || chatLoading) return;
    setChatLoading(true); setChangeSummary('');
    try {
      const res = await fetch('/api/ai-course-refine', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ course, userMessage: chatMsg.trim(),
          eventTitle, region, venue, date, sport, role, companion, budget }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setCourse(data.course);
      setChangeSummary(data.course.change_summary || '코스가 수정되었습니다.');
      setChatMsg('');
    } catch { setChangeSummary('수정 중 오류가 발생했어요. 다시 시도해주세요.'); }
    finally { setChatLoading(false); }
  };

  const reset = () => { setCourse(null); setGenerated(false); setError(''); setForecasts([]); setChangeSummary(''); };
  const selectedRole = ROLE_OPTIONS.find(r=>r.key===role)!;

  // RouteMap용 days 변환
  const routeDays: RouteDay[] = course?.days.map(d => ({
    label: d.label,
    places: d.places.map(p => ({ name:p.name, type:p.type, lat:p.lat, lng:p.lng, duration:p.duration })),
  })) || [];

  return (
    <div className="mb-8">
      <div className="flex items-center gap-2 mb-2">
        <div className="flex items-center gap-1.5 bg-gradient-to-r from-[bg-primary] to-[#1A8A63] text-white text-[13px] font-bold px-3 py-1.5 rounded-full">
          <Sparkles className="w-3.5 h-3.5"/>AI 맞춤 여행 코스
        </div>
        <span className="text-[11px] text-muted">스포츠 대회 전문 플래닝</span>
      </div>
      <p className="text-[13px] text-muted mb-4">
        역할·동행·예산에 맞게 대회 일정 전후 여행 코스 + 식당 예약 연동까지 설계합니다.
      </p>

      {/* ── 선호 설정 패널 ── */}
      <div className="mb-4">
        <PrefsPanel onChange={p => setUserPrefs(p)} />
      </div>

      {/* ── 선택 화면 ── */}
      {!generated ? (
        <div className="bg-white border border-border rounded-2xl p-4 space-y-4">
          {/* 역할 */}
          <div>
            <div className="flex items-center gap-1.5 mb-2 text-[12px] font-bold text-ink">
              <Trophy className="w-3.5 h-3.5 text-[bg-primary]"/> 나의 역할
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map(r => (
                <button key={r.key} onClick={()=>setRole(r.key)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-left transition-all
                    ${role===r.key?'border-[bg-primary] bg-[bg-primary-tint]':'border-border hover:border-[bg-primary]'}`}>
                  <span className="text-xl">{r.icon}</span>
                  <div>
                    <div className={`text-[13px] font-bold ${role===r.key?'text-[bg-primary]':'text-ink'}`}>{r.label}</div>
                    <div className="text-[10px] text-muted">{r.desc}</div>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* 동행 + 인원 */}
          <div>
            <div className="flex items-center gap-1.5 mb-2 text-[12px] font-bold text-ink">
              <Users className="w-3.5 h-3.5 text-[bg-primary]"/> 동행 유형
            </div>
            <div className="flex gap-2 flex-wrap">
              {COMPANION_OPTIONS.map(c => (
                <button key={c.key} onClick={()=>{
                    setCompanion(c.key);
                    setHeadcount(c.key==='solo'?1:c.key==='couple'?2:c.key==='family'?4:8);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border-2 transition-all
                    ${companion===c.key?'border-[bg-primary] bg-[bg-primary-tint] text-[bg-primary]':'border-border text-[#666] hover:border-[bg-primary]'}`}>
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
            {companion!=='solo' && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[12px] text-muted">인원</span>
                <button onClick={()=>setHeadcount(h=>Math.max(1,h-1))}
                  className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-[14px] font-bold text-muted hover:border-[bg-primary]">-</button>
                <span className="text-[14px] font-bold text-ink w-6 text-center">{headcount}</span>
                <button onClick={()=>setHeadcount(h=>Math.min(20,h+1))}
                  className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-[14px] font-bold text-muted hover:border-[bg-primary]">+</button>
                <span className="text-[12px] text-muted">명</span>
              </div>
            )}
          </div>

          {/* 예산 */}
          <div>
            <div className="flex items-center gap-1.5 mb-2 text-[12px] font-bold text-ink">
              <Wallet className="w-3.5 h-3.5 text-[bg-primary]"/> 예산 수준 (1인/1일)
            </div>
            <div className="flex gap-2">
              {BUDGET_OPTIONS.map(b => (
                <button key={b.key} onClick={()=>setBudget(b.key)}
                  className={`flex-1 flex flex-col items-center py-2 rounded-xl border-2 transition-all
                    ${budget===b.key?'border-[bg-primary] bg-[bg-primary-tint]':'border-border hover:border-[bg-primary]'}`}>
                  <span className="text-lg">{b.icon}</span>
                  <span className={`text-[12px] font-bold ${budget===b.key?'text-[bg-primary]':'text-ink'}`}>{b.label}</span>
                  <span className="text-[10px] text-muted">{b.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 생성 버튼 */}
          <button onClick={generate} disabled={loading}
            className={`w-full py-4 rounded-xl flex flex-col items-center gap-1.5 font-bold transition-all
              ${loading?'bg-[bg-primary-tint] border-2 border-[bg-primary] cursor-wait'
                       :'bg-gradient-to-r from-[bg-primary] to-[#1A8A63] text-white hover:opacity-90 active:scale-[0.98]'}`}>
            {loading ? (
              <>
                <div className="w-6 h-6 border-2 border-[bg-primary] border-t-transparent rounded-full animate-spin"/>
                <span className="text-[14px] text-[bg-primary]">AI가 {selectedRole.label} 맞춤 코스 작성 중...</span>
                <span className="text-[11px] text-muted">날씨·운영시간·예약정보·메뉴 분석 중</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5"/>
                <span className="text-[15px]">{selectedRole.icon} {selectedRole.label} 맞춤 코스 받기</span>
                <span className="text-[11px] opacity-80">{headcount}명 · {BUDGET_OPTIONS.find(b=>b.key===budget)?.label} · 식당 예약 연동 포함</span>
              </>
            )}
          </button>
        </div>

      ) : course ? (
        <div>
          {/* 날씨 뱃지 */}
          {forecasts.length > 0 && (
            <div className="flex gap-2 mb-3 flex-wrap">
              {forecasts.map((f,i) => (
                <div key={i} className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border
                  ${f.indoor?'bg-blue-50 border-blue-200 text-blue-700':'bg-green-50 border-green-200 text-green-700'}`}>
                  <span>{f.icon}</span>
                  <span>{f.label}</span>
                  <span className="font-normal">{f.text} {f.temp_max}°/{f.temp_min}°</span>
                  {f.indoor && <span className="text-blue-500">실내 추천</span>}
                </div>
              ))}
            </div>
          )}

          {/* 인트로 카드 */}
          <div className="bg-gradient-to-r from-[bg-primary] to-[#1A8A63] text-white rounded-2xl px-5 py-4 mb-3">
            <div className="flex items-center gap-2 mb-1">
              <Sparkles className="w-4 h-4 text-yellow-300"/>
              <span className="text-[11px] font-bold text-yellow-200">
                {selectedRole.icon} {selectedRole.label} · {headcount}명 · {BUDGET_OPTIONS.find(b=>b.key===budget)?.label}
              </span>
            </div>
            <div className="text-[16px] font-extrabold mb-1">{course.intro}</div>
            {course.role_tip && (
              <div className="text-[12px] text-green-100 flex items-center gap-1">
                <Lightbulb className="w-3 h-3 flex-shrink-0"/>{course.role_tip}
              </div>
            )}
          </div>

          {/* 비용 견적 */}
          {course.budget && (
            <div className="bg-[#F0F9F5] border border-[#C8E6C9] rounded-xl px-4 py-3 mb-3">
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-1.5">
                  <Wallet className="w-3.5 h-3.5 text-[bg-primary]"/>
                  <span className="text-[12px] font-bold text-ink">예상 여행 경비</span>
                </div>
                <div className="text-[13px] font-extrabold text-[bg-primary]">{course.budget.total}</div>
              </div>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1">
                {Object.entries(course.budget.breakdown).map(([k,v]) => (
                  <div key={k} className="flex justify-between text-[11px]">
                    <span className="text-muted">{k}</span>
                    <span className="font-semibold text-ink">{v}</span>
                  </div>
                ))}
              </div>
              <div className="mt-1.5 pt-1.5 border-t border-[#C8E6C9] text-[11px] text-muted text-right">
                1인당 {course.budget.per_person}
              </div>
            </div>
          )}

          {/* 🗺️ 동선 지도 */}
          {routeDays.some(d => d.places.some(p => p.lat && p.lng)) && (
            <div>
              <button onClick={()=>setShowMap(v=>!v)}
                className="flex items-center gap-1.5 text-[13px] font-bold text-ink mb-2">
                🗺️ AI 추천 동선 지도
                <span className="text-[11px] text-muted font-normal ml-1">{showMap?'접기':'펼치기'}</span>
                {showMap?<ChevronUp className="w-3.5 h-3.5 text-muted"/>:<ChevronDown className="w-3.5 h-3.5 text-muted"/>}
              </button>
              {showMap && (
                <RouteMap days={routeDays} venueLat={lat} venueLng={lng} venueName={venue}/>
              )}
            </div>
          )}

          {/* 일별 아코디언 */}
          <div className="space-y-2.5 mb-3">
            {course.days.map((day, di) => (
              <div key={di} className="border-2 rounded-2xl overflow-hidden"
                style={{borderColor:DAY_COLORS[di]+'55'}}>
                <button onClick={()=>setOpenDay(openDay===di?null:di)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left"
                  style={{background:DAY_COLORS[di]+'0D'}}>
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full flex items-center justify-center text-white font-extrabold text-[13px] flex-shrink-0"
                      style={{background:DAY_COLORS[di]}}>
                      {di+1}
                    </span>
                    <div>
                      <div className="font-bold text-[15px] text-ink">{day.label}</div>
                      <div className="text-[12px] text-muted">{day.time}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-muted">{day.places.length}곳</span>
                    {openDay===di?<ChevronUp className="w-4 h-4 text-muted"/>:<ChevronDown className="w-4 h-4 text-muted"/>}
                  </div>
                </button>

                {openDay===di && (
                  <div className="px-4 py-3 space-y-4">
                    {day.places.map((place, pi) => {
                      const isFood = place.type==='음식점'||place.type==='카페';
                      const links  = isFood ? buildReservationLinks(place.name) : null;
                      const isReserveOpen = reserveOpen === `${di}-${pi}`;
                      return (
                        <div key={pi} className="flex gap-3">
                          <div className="flex-shrink-0 flex flex-col items-center">
                            <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold"
                              style={{background:DAY_COLORS[di]}}>
                              {pi+1}
                            </div>
                            {pi<day.places.length-1 && (
                              <div className="w-px flex-1 mt-1" style={{background:DAY_COLORS[di]+'30',minHeight:24}}/>
                            )}
                          </div>
                          <div className="flex-1 pb-2">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <span className="text-lg">{TYPE_ICON[place.type]||'📍'}</span>
                              <span className="font-bold text-[15px] text-ink">{place.name}</span>
                              <span className="text-[11px] text-muted border border-border px-2 py-0.5 rounded-full">{place.type}</span>
                            </div>
                            <p className="text-[13px] text-[#555] leading-relaxed mb-1.5">{place.reason}</p>

                            {/* 메뉴 추천 */}
                            {place.menu && (
                              <div className="flex items-start gap-1.5 bg-orange-50 border border-orange-200 rounded-lg px-2.5 py-1.5 mb-1.5">
                                <UtensilsCrossed className="w-3 h-3 text-orange-500 flex-shrink-0 mt-0.5"/>
                                <span className="text-[12px] text-orange-800 font-medium">{place.menu}</span>
                              </div>
                            )}

                            {/* 최적 방문 시간 */}
                            {place.best_time && (
                              <div className="flex items-start gap-1.5 bg-blue-50 border border-blue-200 rounded-lg px-2.5 py-1.5 mb-1.5">
                                <CalendarClock className="w-3 h-3 text-blue-500 flex-shrink-0 mt-0.5"/>
                                <span className="text-[12px] text-blue-800 font-medium">{place.best_time}</span>
                              </div>
                            )}

                            <div className="flex items-center gap-3 flex-wrap">
                              <div className="flex items-center gap-1 text-[12px] text-muted">
                                <Clock className="w-3 h-3"/> {place.duration}
                              </div>
                              {place.opentime && (
                                <div className="flex items-center gap-1 text-[12px] text-muted">
                                  <Clock className="w-3 h-3 text-blue-400"/> {place.opentime}
                                </div>
                              )}
                              <div className="flex items-center gap-1 text-[12px] text-[bg-primary] font-semibold">
                                <Lightbulb className="w-3 h-3"/> {place.tip}
                              </div>
                            </div>

                            {/* 식당 예약 버튼 */}
                            {isFood && links && (
                              <div className="mt-2">
                                <button
                                  onClick={()=>setReserveOpen(isReserveOpen?null:`${di}-${pi}`)}
                                  className="flex items-center gap-1.5 text-[12px] font-bold text-white bg-[bg-primary] px-3 py-1.5 rounded-full hover:opacity-90 transition-all">
                                  <CalendarClock className="w-3.5 h-3.5"/>
                                  예약하기
                                  {isReserveOpen?<ChevronUp className="w-3 h-3"/>:<ChevronDown className="w-3 h-3"/>}
                                </button>

                                {isReserveOpen && (
                                  <div className="mt-2 p-3 bg-[#F7F7F6] border border-border rounded-xl space-y-2">
                                    <p className="text-[11px] text-muted font-semibold mb-1">예약 플랫폼 선택</p>
                                    <div className="grid grid-cols-1 gap-1.5">
                                      <a href={links.naver} target="_blank" rel="noopener noreferrer"
                                        className="flex items-center justify-between px-3 py-2 bg-[#03C75A] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                                        <span>🟢 네이버 지도 예약</span>
                                        <ExternalLink className="w-3 h-3"/>
                                      </a>
                                      <a href={links.catchtable} target="_blank" rel="noopener noreferrer"
                                        className="flex items-center justify-between px-3 py-2 bg-[#FF6B35] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                                        <span>🟠 캐치테이블</span>
                                        <ExternalLink className="w-3 h-3"/>
                                      </a>
                                      <a href={links.tablelink} target="_blank" rel="noopener noreferrer"
                                        className="flex items-center justify-between px-3 py-2 bg-[#4A90D9] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                                        <span>🔵 테이블링</span>
                                        <ExternalLink className="w-3 h-3"/>
                                      </a>
                                    </div>
                                    <p className="text-[10px] text-muted mt-1">
                                      * 예약은 각 플랫폼에서 진행됩니다
                                    </p>
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* 🍜 로컬 맛집 카드 */}
          {course.local_food && (
            <div className="bg-gradient-to-r from-orange-50 to-yellow-50 border border-orange-200 rounded-2xl px-4 py-4 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-xl">🍜</span>
                <div>
                  <div className="text-[13px] font-extrabold text-ink">{region} 로컬 푸드 추천</div>
                  <div className="text-[11px] text-muted">이 지역에서 꼭 먹어야 하는 음식</div>
                </div>
              </div>
              <div className="flex items-center gap-2 mb-1.5">
                <span className="bg-orange-500 text-white text-[12px] font-bold px-2.5 py-0.5 rounded-full">
                  {course.local_food.dish}
                </span>
              </div>
              <p className="text-[13px] text-[#555] leading-relaxed mb-2">{course.local_food.desc}</p>
              <div className="flex flex-col gap-1">
                <div className="flex items-start gap-1.5 text-[12px]">
                  <span className="text-muted flex-shrink-0">📍 가게</span>
                  <span className="font-semibold text-ink">{course.local_food.where}</span>
                </div>
                <div className="flex items-start gap-1.5 text-[12px]">
                  <UtensilsCrossed className="w-3 h-3 text-orange-500 flex-shrink-0 mt-0.5"/>
                  <span className="text-orange-800 font-medium">{course.local_food.menu_tip}</span>
                </div>
              </div>
              {/* 로컬 맛집 예약 */}
              <div className="mt-3 flex gap-2">
                <a href={`https://map.naver.com/p/search/${encodeURIComponent(course.local_food.where)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#03C75A] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                  네이버 지도 <ExternalLink className="w-3 h-3"/>
                </a>
                <a href={`https://app.catchtable.co.kr/ct/search?keyword=${encodeURIComponent(course.local_food.where)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#FF6B35] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                  캐치테이블 <ExternalLink className="w-3 h-3"/>
                </a>
                <a href={`https://www.tablelink.co.kr/search?searchWord=${encodeURIComponent(course.local_food.where)}`}
                  target="_blank" rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1 py-2 bg-[#4A90D9] text-white rounded-xl text-[12px] font-bold hover:opacity-90">
                  테이블링 <ExternalLink className="w-3 h-3"/>
                </a>
              </div>
            </div>
          )}

          {/* 종목·전체 팁 */}
          <div className="space-y-2">
            {course.sport_tip && (
              <div className="bg-[#EAF4FF] border border-[#BBDEFB] rounded-xl px-4 py-3 flex items-start gap-2">
                <Trophy className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5"/>
                <p className="text-[13px] text-[#1A5276] font-medium">🏅 종목 팁: {course.sport_tip}</p>
              </div>
            )}
            <div className="bg-[#FFF9E6] border border-[#FFE0A0] rounded-xl px-4 py-3 flex items-start gap-2">
              <Lightbulb className="w-4 h-4 text-[#E67E22] flex-shrink-0 mt-0.5"/>
              <p className="text-[13px] text-[#7D5A00] font-medium">{course.tip}</p>
            </div>
          </div>

          {/* 💬 코스 채팅 수정 */}
          <div className="bg-[#F7F7F6] border border-border rounded-2xl p-4 mt-3">
            <div className="flex items-center gap-2 mb-2">
              <MessageCircle className="w-4 h-4 text-[bg-primary]"/>
              <span className="text-[13px] font-bold text-ink">코스 수정 요청</span>
              <span className="text-[11px] text-muted">원하는 변경사항을 말해보세요</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {['숙박 더 저렴하게','채식 식당으로 바꿔줘','2일차 일정 줄여줘','카페 더 추가해줘','관광지 위주로'].map(s => (
                <button key={s} onClick={()=>setChatMsg(s)}
                  className="text-[11px] px-2.5 py-1 bg-white border border-border rounded-full text-muted hover:border-[bg-primary] hover:text-[bg-primary] transition-all">
                  {s}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <textarea ref={chatRef} value={chatMsg} onChange={e=>setChatMsg(e.target.value)}
                onKeyDown={e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();refine();}}}
                placeholder="예) 첫째날 저녁 식당을 현지 해산물 맛집으로 바꿔줘"
                rows={2}
                className="flex-1 text-[13px] px-3 py-2 border border-border rounded-xl resize-none focus:outline-none focus:border-[bg-primary]"/>
              <button onClick={refine} disabled={chatLoading || !chatMsg.trim()}
                className={`flex-shrink-0 w-10 h-10 rounded-xl flex items-center justify-center transition-all self-end
                  ${chatLoading||!chatMsg.trim() ? 'bg-[#eee] text-muted' : 'bg-[bg-primary] text-white hover:opacity-90'}`}>
                {chatLoading
                  ? <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"/>
                  : <Send className="w-4 h-4"/>}
              </button>
            </div>
            {changeSummary && (
              <div className="mt-2 flex items-center gap-1.5 text-[12px] text-[bg-primary] font-semibold">
                <CheckCircle className="w-3.5 h-3.5 flex-shrink-0"/>
                {changeSummary}
              </div>
            )}
          </div>

          {/* 모델 + 다시 생성 */}
          <div className="flex items-center justify-between mt-3">
            {usedModel && <span className="text-[11px] text-muted">✨ {usedModel}</span>}
            <button onClick={reset}
              className="flex items-center gap-1.5 text-[12px] text-muted hover:text-[bg-primary] transition-colors ml-auto">
              <RefreshCw className="w-3.5 h-3.5"/> 다른 조건으로 다시 받기
            </button>
          </div>
        </div>
      ) : null}

      {error && <div className="text-[13px] text-red-500 mt-2">{error}</div>}
    </div>
  );
}
