import { NextRequest, NextResponse } from 'next/server';

export async function GET() {
  const key = process.env.GEMINI_API_KEY;
  return NextResponse.json({
    hasKey: !!key,
    keyPrefix: key ? key.slice(0, 6) + '...' : 'NONE',
  });
}

// ── 역할별 플래닝 관점 ──
const ROLE_CONTEXT: Record<string, string> = {
  player: `사용자는 대회 참가 선수입니다.
- 경기 전날: 과도한 체력 소모 금지, 탄수화물 충전 식사(파스타·밥·빵), 숙면 준비, 가벼운 스트레칭 위주
- 경기 당일: 경기 시작 2~3시간 전 활동 종료, 경기 후 단백질·수분 보충 식사, 근육 이완(온욕·마사지) 가능 장소
- 다음날: 회복 집중, 가벼운 관광만, 고강도 활동 금지`,

  cheerer: `사용자는 선수를 응원하러 온 응원단입니다.
- 응원 명소 및 최적 관람 포지션 중심
- 대기 시간 활용할 수 있는 근처 카페·맛집
- 단체 이동을 고려한 대형 식당, 주차 가능 여부
- 경기 종료 후 선수와 합류할 수 있는 장소`,

  audience: `사용자는 경기를 관람하러 온 일반 관객입니다.
- 여유로운 일정, 경기장 주변 관광 위주
- 경기 전후 맛집·카페 탐방
- 지역 명소와 대회를 함께 즐기는 복합 코스`,

  traveler: `사용자는 대회를 계기로 해당 지역을 여행하러 온 여행자입니다.
- 대회는 배경, 지역 관광이 메인
- 현지 특산물·음식·문화 체험 중심
- 대회 경기장 방문은 선택사항으로만 포함`,
};

// ── 종목별 체력·주의사항 ──
const SPORT_CONTEXT: Record<string, string> = {
  마라톤:   '42.195km 완주로 체력 소모 극심. 완주 후 단백질·전해질 보충 필수. 발 물집·근육통 대비.',
  러닝:     '중거리 달리기. 경기 후 가벼운 스트레칭과 단백질 보충 권장.',
  사이클:   '장거리 사이클. 허리·무릎 피로 누적. 경기 후 온욕·마사지 적합.',
  수영:     '전신 근육 사용. 경기 후 보온과 체온 유지 중요.',
  태권도:   '격투 종목. 경기 당일 고강도 집중. 전날 완전 휴식 권장.',
  골프:     '장시간 걷기+집중력. 경기 전날 충분한 수면과 가벼운 스트레칭.',
  축구:     '90분 전력질주. 경기 후 아이싱·수분 보충. 단체 회식 문화.',
  야구:     '경기 시간 3~4시간 대기 많음. 관람객도 체력 소모 적음. 맥주·간식 문화.',
  농구:     '코트 내 고강도 플레이. 경기 후 근육 이완 중요.',
  배구:     '점프·리시브 반복. 무릎·발목 피로 집중.',
  빙상:     '실내 경기. 체온 조절 중요. 경기장 외부 이동 시 방한 필수.',
  스키:     '설상 종목. 경기 후 근육 경직 심함. 온욕·사우나 적합.',
  종합:     '복합 종목 대회. 종목별 체력 소모 상이.',
};

// ── 예산 가이드 ──
const BUDGET_GUIDE: Record<string, string> = {
  low:  '절약 여행 (1인 1일 3~5만원 기준). 저렴한 식당, 게스트하우스, 무료 관광지 위주.',
  mid:  '일반 여행 (1인 1일 7~12만원 기준). 평균 식당, 비즈니스 호텔, 유료 관광지 포함.',
  high: '프리미엄 여행 (1인 1일 15만원 이상). 고급 레스토랑, 호텔, 특별 체험 위주.',
};

// ── 동행 유형 ──
const COMPANION_GUIDE: Record<string, string> = {
  solo:   '혼자 여행. 개인 취향 최우선, 소규모 식당·혼밥 가능 장소 선호.',
  couple: '2인 커플 여행. 분위기 좋은 식당·카페, 사진 명소 중요.',
  family: '가족 여행. 아이 동반 가능 여부 확인, 넓은 식당, 안전한 관광지.',
  group:  '단체 여행. 대형 식당 (단체석 필수), 대형 버스 주차 가능 장소.',
};

export async function POST(req: NextRequest) {
  const {
    eventTitle, region, venue, date, sport,
    nearbySpots,
    forecasts      = [],           // 날씨 예보 배열
    role           = 'audience',   // player | cheerer | audience | traveler
    companion      = 'couple',     // solo | couple | family | group
    headcount      = 2,
    budget         = 'mid',        // low | mid | high
    userPrefsPrompt = '',           // 사용자 선호 (PrefsPanel에서 주입)
  } = await req.json();

  // ── TourAPI 데이터 (운영시간 + 좌표 포함) ──
  const spotsText = nearbySpots?.length > 0
    ? nearbySpots.map((s: {name:string; addr:string; type:string; opentime?:string; dist?:number; lat?:number; lng?:number}) => {
        const dist  = s.dist  ? ` (${s.dist < 1000 ? Math.round(s.dist)+'m' : (s.dist/1000).toFixed(1)+'km'})` : '';
        const hours = s.opentime ? ` ⏰${s.opentime}` : '';
        const coord = (s.lat && s.lng) ? ` [${s.lat.toFixed(5)},${s.lng.toFixed(5)}]` : '';
        return `- [${s.type}] ${s.name}${dist}${coord} : ${s.addr}${hours}`;
      }).join('\n')
    : '- 정보 없음 (지역 일반 추천 활용)';

  // ── 날씨 예보 블록 ──
  const weatherText = forecasts?.length > 0
    ? forecasts.map((f: {label:string; icon:string; text:string; temp_max:number; temp_min:number; precip:number; indoor:boolean}) =>
        `${f.label}(${f.icon}${f.text} 최고${f.temp_max}°/최저${f.temp_min}°${f.precip>0?` 강수${f.precip}mm`:''})${f.indoor?' → 실내 장소 우선':''}`
      ).join(' | ')
    : '예보 없음 (날씨 무관 추천)';

  const roleCtx    = ROLE_CONTEXT[role]            || ROLE_CONTEXT['audience'];
  const sportCtx   = SPORT_CONTEXT[sport]          || '';
  const budgetCtx  = BUDGET_GUIDE[budget]          || BUDGET_GUIDE['mid'];
  const companionCtx = COMPANION_GUIDE[companion]  || COMPANION_GUIDE['couple'];

  const roleLabel: Record<string, string> = {
    player:'선수·참가자', cheerer:'응원단', audience:'관람객', traveler:'여행객'
  };
  const companionLabel: Record<string, string> = {
    solo:'혼자', couple:'2인 커플', family:'가족', group:'단체'
  };

  const prompt = `당신은 한국 스포츠 여행 전문 AI 플래너입니다. 아래 조건에 맞는 3일 여행 코스를 JSON으로 작성하세요.

━━━ 대회 정보 ━━━
대회명: ${eventTitle}
종목:   ${sport}
장소:   ${region} · ${venue}
날짜:   ${date}

━━━ 여행자 프로필 ━━━
역할:   ${roleLabel[role] || '관람객'}
동행:   ${companionLabel[companion] || '2인'} (총 ${headcount}명)
예산:   ${budgetCtx}

━━━ 역할별 플래닝 원칙 ━━━
${roleCtx}

━━━ 종목 특화 정보 ━━━
${sportCtx || '해당 없음'}

━━━ 동행 유형 고려사항 ━━━
${companionCtx}

━━━ 사용자 개인 선호 ━━━
${userPrefsPrompt || '(설정 없음)'}

━━━ 대회 날짜 날씨 예보 ━━━
${weatherText}
날씨가 나쁜 날(🌧️/🌨️/⛈️)에는 반드시 실내 장소 위주로 구성하세요.

━━━ 주변 실제 관광지 (한국관광공사 TourAPI) ━━━
아래 장소들은 대회장 주변의 실제 데이터입니다. 운영시간·좌표 반드시 고려하세요.
${spotsText}

━━━ 출력 규칙 ━━━
1. 반드시 JSON만 출력 (마크다운·설명 텍스트 없음)
2. days는 정확히 3개: ["전날 준비", "대회 당일", "다음날 귀가"]
3. 각 day의 places는 2~3개
4. TourAPI 장소를 최대한 활용, 없으면 지역 대표 장소로
5. 운영시간·휴무일 감안하여 현실적인 일정
6. 비용은 ${headcount}명 기준으로 계산
7. lat/lng: TourAPI 제공 좌표 그대로 사용, 모르는 장소면 null
8. 음식점·카페는 반드시 menu와 best_time 필드를 채울 것

{
  "intro": "15자 이내 코스 한줄 소개",
  "role_tip": "${roleLabel[role] || '관람객'}을 위한 핵심 조언 (25자 이내)",
  "days": [
    {
      "label": "전날 준비",
      "time": "오후부터 저녁",
      "places": [
        {
          "name": "장소명",
          "reason": "이 역할에 맞는 추천 이유 (30자)",
          "duration": "약X시간",
          "tip": "실용적 팁 (20자)",
          "type": "관광지|음식점|숙박|카페|레포츠|기타",
          "opentime": "운영시간 (모르면 빈 문자열)",
          "lat": 37.12345,
          "lng": 127.12345,
          "menu": "음식점·카페면 추천 메뉴 1~3가지, 아니면 null",
          "best_time": "음식점·카페면 최적 방문 시간, 아니면 null"
        }
      ]
    },
    {"label":"대회 당일","time":"경기 전후","places":[...]},
    {"label":"다음날 귀가","time":"오전~오후","places":[...]}
  ],
  "budget": {
    "total": "${headcount}명 기준 총 예상 비용 (예: 약 28만원)",
    "per_person": "1인당 예상 비용",
    "breakdown": {
      "숙박": "금액",
      "식사": "금액",
      "교통": "금액",
      "관광·체험": "금액"
    }
  },
  "sport_tip": "종목 특화 꿀팁 (30자)",
  "tip": "전체 여행 핵심 팁 (30자)",
  "local_food": {
    "dish": "${region} 대표 향토 음식 이름",
    "desc": "이 음식의 특징과 꼭 먹어야 하는 이유 (40자)",
    "where": "대표 맛집 또는 먹을 수 있는 장소 (실제 존재하는 곳)",
    "menu_tip": "주문 팁 (예: 2인 기준 소+국밥 조합 추천)"
  }
}`;

  const GEMINI_KEY = process.env.GEMINI_API_KEY;
  if (!GEMINI_KEY) {
    return NextResponse.json({ ok: false, error: 'GEMINI_API_KEY 환경변수 없음' }, { status: 500 });
  }

  const MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];
  let lastErr = '';

  for (const model of MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': GEMINI_KEY },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { maxOutputTokens: 3500, temperature: 0.6 },
            }),
          }
        );
        const rawBody = await res.text();
        if (!res.ok) {
          lastErr = `${model}:${res.status}:${rawBody.slice(0, 200)}`;
          if (res.status === 429 || res.status === 503) {
            await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
            continue;
          }
          break;
        }
        const data      = JSON.parse(rawBody);
        const text      = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (!text) { lastErr = `empty from ${model}`; break; }
        const jsonMatch = text.match(/\{[\s\S]*\}/);
        if (!jsonMatch) { lastErr = `no JSON: ${text.slice(0,100)}`; break; }
        const course = JSON.parse(jsonMatch[0]);
        return NextResponse.json({ ok: true, course, model });
      } catch (e: any) {
        lastErr = String(e);
      }
    }
  }

  return NextResponse.json({ ok: false, error: lastErr }, { status: 500 });
}
