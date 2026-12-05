import { NextRequest, NextResponse } from 'next/server';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

async function callGemini(apiKey: string, prompt: string, maxTokens = 2000) {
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
              generationConfig: { temperature: 0.6, maxOutputTokens: maxTokens },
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

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ ok: false, error: 'API 키 없음' }, { status: 500 });

  const { sport, role, companion, headcount, nights, weather, region } = await req.json();

  const weatherNote = weather
    ? `날씨: ${weather.text} (최고 ${weather.temp_max}°C, 최저 ${weather.temp_min}°C, 강수 ${weather.precip}mm)${weather.indoor ? ' — 비/눈 예보 있음' : ''}`
    : '';

  const prompt = `당신은 스포츠 여행 전문 AI 플래너입니다.

[여행 정보]
- 종목: ${sport}
- 역할: ${role} (player=선수 / cheerer=응원단 / audience=관람객 / traveler=여행객)
- 동행: ${companion} ${headcount}명
- 숙박: ${nights}박
- 지역: ${region}
${weatherNote}

이 조건에 맞는 짐 체크리스트를 카테고리별로 작성하세요.
각 항목은 중요도(essential=필수 / recommended=추천 / optional=선택)를 표시하세요.

{
  "title": "짐 싸기 체크리스트 제목",
  "summary": "핵심 준비사항 한줄 요약",
  "categories": [
    {
      "name": "카테고리명 (예: 경기 용품, 의류, 세면도구, 의약품, 음식·음료, 편의용품, 디지털 기기)",
      "emoji": "🎽",
      "items": [
        { "name": "아이템명", "importance": "essential|recommended|optional", "note": "팁 (선택)" }
      ]
    }
  ],
  "weather_tips": ["날씨 관련 추가 준비 팁 (최대 3개)"],
  "sport_special": "이 종목만의 특별 준비 사항 한줄"
}

- 선수는 경기 장비를 필수로 포함, 관람객은 경기 관람 편의 용품 위주
- 비/눈 예보 시 우비, 방수 가방 등 추가
- 가족·단체는 공통 비상약, 간식 추가
- 총 25~40개 항목, JSON만 반환하세요`;

  try {
    const { text, model } = await callGemini(apiKey, prompt);
    const raw = extractJSON(text);
    const checklist = JSON.parse(raw);
    return NextResponse.json({ ok: true, checklist, model });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
