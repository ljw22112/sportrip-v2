'use client';
import { useState } from 'react';
import { Sparkles, Clock, Lightbulb, ChevronDown, ChevronUp, RefreshCw, Wallet, Users, Trophy } from 'lucide-react';

// ───────── 타입 ─────────
interface Place {
  name: string; reason: string; duration: string; tip: string; type: string; opentime?: string;
}
interface DayPlan {
  label: string; time: string; places: Place[];
}
interface BudgetBreakdown {
  숙박: string; 식사: string; 교통: string; '관광·체험': string;
}
interface Course {
  intro:     string;
  role_tip?: string;
  days:      DayPlan[];
  budget?:   { total: string; per_person: string; breakdown: BudgetBreakdown };
  sport_tip?: string;
  tip:       string;
}

interface Props {
  eventTitle: string; region: string; venue: string;
  date: string; sport: string; lat: number; lng: number;
}

type RoleType      = 'player' | 'cheerer' | 'audience' | 'traveler';
type CompanionType = 'solo' | 'couple' | 'family' | 'group';
type BudgetType    = 'low' | 'mid' | 'high';

// ───────── 상수 ─────────
const TYPE_ICON: Record<string, string> = {
  관광지:'🏛️', 음식점:'🍽️', 숙박:'🏨', 카페:'☕', 레포츠:'🏃', 산책:'🚶', 기타:'📍'
};
const DAY_COLORS = ['#1A7A54', '#1A5276', '#7D3C98'];

const ROLE_OPTIONS: { key: RoleType; icon: string; label: string; desc: string }[] = [
  { key:'player',   icon:'🏅', label:'선수·참가자', desc:'컨디션 최우선 코스' },
  { key:'cheerer',  icon:'📣', label:'응원단',      desc:'응원·단체 동선' },
  { key:'audience', icon:'👀', label:'관람객',      desc:'경기+관광 균형' },
  { key:'traveler', icon:'🗺️', label:'여행객',      desc:'지역 관광 위주' },
];
const COMPANION_OPTIONS: { key: CompanionType; icon: string; label: string }[] = [
  { key:'solo',   icon:'🙋', label:'혼자'  },
  { key:'couple', icon:'👫', label:'2인'   },
  { key:'family', icon:'👨‍👩‍👧', label:'가족'  },
  { key:'group',  icon:'👥', label:'단체'  },
];
const BUDGET_OPTIONS: { key: BudgetType; icon: string; label: string; sub: string }[] = [
  { key:'low',  icon:'💰', label:'절약',      sub:'3~5만/일' },
  { key:'mid',  icon:'💳', label:'보통',      sub:'7~12만/일' },
  { key:'high', icon:'💎', label:'프리미엄',  sub:'15만+/일' },
];

// ───────── 컴포넌트 ─────────
export function AICourseSection({ eventTitle, region, venue, date, sport, lat, lng }: Props) {
  const [course,     setCourse]     = useState<Course | null>(null);
  const [loading,    setLoading]    = useState(false);
  const [error,      setError]      = useState('');
  const [openDay,    setOpenDay]    = useState<number | null>(0);
  const [generated,  setGenerated]  = useState(false);
  const [usedModel,  setUsedModel]  = useState('');

  // 선택 상태
  const [role,       setRole]       = useState<RoleType>('audience');
  const [companion,  setCompanion]  = useState<CompanionType>('couple');
  const [headcount,  setHeadcount]  = useState(2);
  const [budget,     setBudget]     = useState<BudgetType>('mid');

  const generate = async () => {
    setLoading(true);
    setError('');
    try {
      // 1. TourAPI 주변 관광지 병렬 조회 (운영시간 포함)
      let nearbySpots: {name:string; addr:string; type:string; opentime?:string; dist?:number}[] = [];
      try {
        const types = [
          {id:'12',label:'관광지'},{id:'39',label:'음식점'},{id:'32',label:'숙박'},{id:'28',label:'레포츠'}
        ];
        const results = await Promise.allSettled(
          types.map(t => fetch(`/api/tour?lat=${lat}&lng=${lng}&type=${t.id}&rows=4`)
            .then(r => r.json())
            .then(d => ({ label: t.label, items: d.items || [] })))
        );
        const rawSpots: {name:string; addr:string; type:string; dist?:number; contentId:string; typeId:string}[] = [];
        results.forEach(r => {
          if (r.status === 'fulfilled') {
            r.value.items.slice(0, 3).forEach((it: {name:string;addr:string;dist?:number;contentId:string;typeId:string}) => {
              rawSpots.push({ name: it.name, addr: it.addr, type: r.value.label, dist: it.dist, contentId: it.contentId, typeId: it.typeId });
            });
          }
        });

        // 운영시간 병렬 조회
        const detailResults = await Promise.allSettled(
          rawSpots.map(s => s.contentId
            ? fetch(`/api/tour-detail?contentId=${s.contentId}&contentTypeId=${s.typeId}`)
                .then(r => r.json())
                .then(d => ({ ...s, opentime: d.opentime || '' }))
            : Promise.resolve({ ...s, opentime: '' })
          )
        );
        detailResults.forEach(r => {
          if (r.status === 'fulfilled') nearbySpots.push(r.value);
        });
      } catch {}

      // 2. Gemini 호출
      const res = await fetch('/api/ai-course', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventTitle, region, venue, date, sport, nearbySpots, role, companion, headcount, budget }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error || 'AI 응답 오류');

      setCourse(data.course);
      setUsedModel(data.model || '');
      setGenerated(true);
      setOpenDay(0);
    } catch {
      setError('코스 생성 중 오류가 발생했어요. 다시 시도해주세요.');
    } finally {
      setLoading(false);
    }
  };

  const reset = () => { setCourse(null); setGenerated(false); setError(''); };

  const selectedRole = ROLE_OPTIONS.find(r => r.key === role)!;

  return (
    <div className="mb-8">
      {/* 헤더 */}
      <div className="flex items-center gap-2 mb-2">
        <div className="flex items-center gap-1.5 bg-gradient-to-r from-[bg-primary] to-[#1A8A63] text-white text-[13px] font-bold px-3 py-1.5 rounded-full">
          <Sparkles className="w-3.5 h-3.5"/>AI 맞춤 여행 코스
        </div>
        <span className="text-[11px] text-muted">스포츠 대회 전문 플래닝</span>
      </div>
      <p className="text-[13px] text-muted mb-4">
        역할·동행·예산에 맞게 대회 일정 전후 여행 코스를 AI가 설계합니다.
      </p>

      {!generated ? (
        <div className="bg-white border border-border rounded-2xl p-4 space-y-4">
          {/* 역할 선택 */}
          <div>
            <div className="flex items-center gap-1.5 mb-2 text-[12px] font-bold text-ink">
              <Trophy className="w-3.5 h-3.5 text-[bg-primary]"/> 나의 역할
            </div>
            <div className="grid grid-cols-2 gap-2">
              {ROLE_OPTIONS.map(r => (
                <button key={r.key} onClick={() => setRole(r.key)}
                  className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-2 text-left transition-all
                    ${role===r.key ? 'border-[bg-primary] bg-[bg-primary-tint]' : 'border-border bg-white hover:border-[bg-primary]'}`}>
                  <span className="text-xl">{r.icon}</span>
                  <div>
                    <div className={`text-[13px] font-bold ${role===r.key ? 'text-[bg-primary]' : 'text-ink'}`}>{r.label}</div>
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
                <button key={c.key} onClick={() => {
                    setCompanion(c.key);
                    if (c.key==='solo') setHeadcount(1);
                    else if (c.key==='couple') setHeadcount(2);
                    else if (c.key==='family') setHeadcount(4);
                    else setHeadcount(8);
                  }}
                  className={`px-3 py-1.5 rounded-full text-[12px] font-semibold border-2 transition-all
                    ${companion===c.key ? 'border-[bg-primary] bg-[bg-primary-tint] text-[bg-primary]' : 'border-border text-[#666] hover:border-[bg-primary]'}`}>
                  {c.icon} {c.label}
                </button>
              ))}
            </div>
            {companion !== 'solo' && (
              <div className="flex items-center gap-2 mt-2">
                <span className="text-[12px] text-muted">인원</span>
                <button onClick={() => setHeadcount(h => Math.max(1, h-1))}
                  className="w-6 h-6 rounded-full border border-border flex items-center justify-center text-[14px] font-bold text-muted hover:border-[bg-primary]">-</button>
                <span className="text-[14px] font-bold text-ink w-6 text-center">{headcount}</span>
                <button onClick={() => setHeadcount(h => Math.min(20, h+1))}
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
                <button key={b.key} onClick={() => setBudget(b.key)}
                  className={`flex-1 flex flex-col items-center py-2 rounded-xl border-2 text-center transition-all
                    ${budget===b.key ? 'border-[bg-primary] bg-[bg-primary-tint]' : 'border-border hover:border-[bg-primary]'}`}>
                  <span className="text-lg">{b.icon}</span>
                  <span className={`text-[12px] font-bold ${budget===b.key ? 'text-[bg-primary]' : 'text-ink'}`}>{b.label}</span>
                  <span className="text-[10px] text-muted">{b.sub}</span>
                </button>
              ))}
            </div>
          </div>

          {/* 생성 버튼 */}
          <button onClick={generate} disabled={loading}
            className={`w-full py-4 rounded-xl flex flex-col items-center gap-1.5 font-bold transition-all
              ${loading
                ? 'bg-[bg-primary-tint] border-2 border-[bg-primary] cursor-wait'
                : 'bg-gradient-to-r from-[bg-primary] to-[#1A8A63] text-white hover:opacity-90 active:scale-[0.98]'}`}>
            {loading ? (
              <>
                <div className="w-6 h-6 border-2 border-[bg-primary] border-t-transparent rounded-full animate-spin"/>
                <span className="text-[14px] text-[bg-primary]">AI가 {selectedRole.label} 맞춤 코스를 짜고 있어요...</span>
                <span className="text-[11px] text-muted">TourAPI 운영시간 · 동선 · 비용 분석 중</span>
              </>
            ) : (
              <>
                <Sparkles className="w-5 h-5"/>
                <span className="text-[15px]">{selectedRole.icon} {selectedRole.label} 맞춤 코스 받기</span>
                <span className="text-[11px] opacity-80">{headcount}명 · {BUDGET_OPTIONS.find(b=>b.key===budget)?.label} · 3일 플랜</span>
              </>
            )}
          </button>
        </div>
      ) : course ? (
        <div>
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

          {/* 일별 아코디언 */}
          <div className="space-y-2.5 mb-3">
            {course.days.map((day, di) => (
              <div key={di} className="border-2 rounded-2xl overflow-hidden"
                style={{borderColor: DAY_COLORS[di] + '55'}}>
                <button onClick={() => setOpenDay(openDay===di ? null : di)}
                  className="w-full flex items-center justify-between px-4 py-3.5 text-left"
                  style={{background: DAY_COLORS[di] + '0D'}}>
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full flex items-center justify-center text-white font-extrabold text-[13px] flex-shrink-0"
                      style={{background: DAY_COLORS[di]}}>
                      {di + 1}
                    </span>
                    <div>
                      <div className="font-bold text-[15px] text-ink">{day.label}</div>
                      <div className="text-[12px] text-muted">{day.time}</div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[12px] text-muted">{day.places.length}곳</span>
                    {openDay===di ? <ChevronUp className="w-4 h-4 text-muted"/> : <ChevronDown className="w-4 h-4 text-muted"/>}
                  </div>
                </button>

                {openDay === di && (
                  <div className="px-4 py-3 space-y-4">
                    {day.places.map((place, pi) => (
                      <div key={pi} className="flex gap-3">
                        <div className="flex-shrink-0 flex flex-col items-center">
                          <div className="w-6 h-6 rounded-full flex items-center justify-center text-white text-[11px] font-bold"
                            style={{background: DAY_COLORS[di]}}>
                            {pi + 1}
                          </div>
                          {pi < day.places.length - 1 && (
                            <div className="w-px flex-1 mt-1" style={{background: DAY_COLORS[di] + '30', minHeight:24}}/>
                          )}
                        </div>
                        <div className="flex-1 pb-2">
                          <div className="flex items-center gap-2 mb-1 flex-wrap">
                            <span className="text-lg">{TYPE_ICON[place.type] || '📍'}</span>
                            <span className="font-bold text-[15px] text-ink">{place.name}</span>
                            <span className="text-[11px] text-muted border border-border px-2 py-0.5 rounded-full">{place.type}</span>
                          </div>
                          <p className="text-[13px] text-[#555] leading-relaxed mb-1.5">{place.reason}</p>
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
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>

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

          {/* 모델 표시 + 다시 생성 */}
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
