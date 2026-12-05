import { NextRequest, NextResponse } from 'next/server';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

async function callGemini(apiKey: string, prompt: string, maxTokens = 2500) {
  for (const model of GEMINI_MODELS) {
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { temperature: 0.7, maxOutputTokens: maxTokens },
            }),
          }
        );
        if (res.status === 429 || res.status === 503) {
          await new Promise(r => setTimeout(r, 1200 * (attempt + 1)));
          continue;
        }
        if (!res.ok) break;
        const data = await res.json();
        const text = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        if (text) return { text, model };
        break;
      } catch { continue; }
    }
  }
  throw new Error('Gemini 호출 실패');
}

function extractJSON(text: string) {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  const start = text.indexOf('{');
  const end   = text.lastIndexOf('}');
  if (start !== -1 && end > start) return text.slice(start, end + 1);
  return text.trim();
}

// 역할별 경기 당일 행동 패턴
const ROLE_MATCH_DAY: Record<string, string> = {
  player: `선수입니다.
- 기상 후: 가벼운 스트레칭, 탄수화물 위주 아침 (경기 3시간 전까지 식사 완료)
- 출발: 경기 시작 2시간 전 경기장 도착, 워밍업
- 경기 중: 집중
- 경기 후: 쿨다운 스트레칭, 단백질 보충 식사, 아이싱/온욕`,

  cheerer: `응원단입니다.
- 응원 도구 준비, 단체 집결 시간 중요
- 경기 1~1.5시간 전 경기장 주변 집결
- 경기 전 단체 식사 또는 편의점 도시락
- 경기 후 단체 뒤풀이 맛집`,

  audience: `일반 관람객입니다.
- 여유로운 아침, 경기 1시간 전 도착
- 경기장 주변 맛집/카페 탐방
- 경기 후 여운을 즐기며 근처 관광`,

  traveler: `여행 겸 관람객입니다.
- 오전 지역 관광 먼저
- 경기 30~60분 전 도착
- 경기 후 야시장/저녁 맛집으로 이동`,
};

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ ok: false, error: 'API 키 없음' }, { status: 500 });

  const { eventTitle, region, venue, date, sport, startTime, role, companion, headcount, nearbyFood, weather } = await req.json();

  const matchStart = startTime || '14:00';
  const roleCtx = ROLE_MATCH_DAY[role] || ROLE_MATCH_DAY.audience;
  const weatherNote = weather ? `날씨: ${weather.text} (최고 ${weather.temp_max}°C, 최저 ${weather.temp_min}°C)${weather.indoor ? ' — 실내 이동 최소화 권장' : ''}` : '';
  const foodList = nearbyFood?.length ? nearbyFood.map((f:any)=>f.name).join(', ') : '일반 식당';

  const prompt = `당신은 스포츠 여행 전문 AI 플래너입니다.

[이벤트]
- 대회: ${eventTitle}
- 종목: ${sport} / 경기장: ${venue} (${region})
- 경기 당일: ${date} / 경기 시작: ${matchStart}
- 역할: ${roleCtx}
- 동행: ${companion} ${headcount}명
${weatherNote}
- 주변 식당: ${foodList}

경기 당일 기상부터 취침까지 시간 단위 타임라인을 JSON으로 작성하세요.
8~12개 항목, 경기 시작 기준으로 전후를 균형있게 배치하세요.

{
  "date": "${date}",
  "match_time": "${matchStart}",
  "summary": "경기 당일 한줄 요약",
  "timeline": [
    {
      "time": "07:00",
      "emoji": "☀️",
      "title": "기상 및 아침 준비",
      "desc": "구체적인 행동 설명 1~2문장",
      "type": "준비|이동|식사|경기|관광|휴식|뒤풀이",
      "spot": "장소명 또는 null",
      "tip": "실용적인 팁 (선택)"
    }
  ],
  "key_points": ["중요 포인트 1", "중요 포인트 2", "중요 포인트 3"]
}

JSON만 반환하세요.`;

  try {
    const { text, model } = await callGemini(apiKey, prompt);
    const raw = extractJSON(text);
    const timeline = JSON.parse(raw);
    return NextResponse.json({ ok: true, timeline, model });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
