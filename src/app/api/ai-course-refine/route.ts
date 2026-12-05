import { NextRequest, NextResponse } from 'next/server';

const GEMINI_MODELS = ['gemini-2.5-flash', 'gemini-1.5-flash', 'gemini-1.5-flash-8b'];

async function callGemini(apiKey: string, prompt: string, maxTokens = 3000): Promise<{ text: string; model: string }> {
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
  throw new Error('모든 Gemini 모델 호출 실패');
}

function extractJSON(text: string): string {
  const fence = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (fence) return fence[1].trim();
  // 가장 바깥 { } 추출
  const start = text.indexOf('{');
  const end   = text.lastIndexOf('}');
  if (start !== -1 && end > start) return text.slice(start, end + 1);
  return text.trim();
}

export async function POST(req: NextRequest) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return NextResponse.json({ ok: false, error: 'API 키 없음' }, { status: 500 });

  const { course, userMessage, eventTitle, region, venue, date, sport, role, companion, budget } = await req.json();

  const prompt = `당신은 스포츠 여행 전문 AI 플래너입니다.

[현재 여행 코스 JSON]
${JSON.stringify(course, null, 2)}

[이벤트 정보]
- 대회: ${eventTitle}
- 지역: ${region} / 경기장: ${venue}
- 날짜: ${date} / 종목: ${sport}
- 역할: ${role} / 동행: ${companion} / 예산: ${budget}

[사용자 수정 요청]
"${userMessage}"

위 코스에서 사용자가 요청한 부분만 수정해서 전체 코스 JSON을 반환하세요.
- 나머지 내용은 최대한 유지하되, 요청에 맞게 해당 부분만 변경
- 식당 변경 요청 시: 같은 지역, 비슷한 거리, 적합한 메뉴로 대체
- 가격대 변경: 예산 수준에 맞게 전체적으로 조정
- 일정 축소/확대: 하루 여행 시간 균형 유지
- 반드시 원본과 동일한 JSON 구조로 반환

JSON 구조:
{
  "intro": string,
  "role_tip": string,
  "days": [{ "label": string, "time": string, "places": [{ "name": string, "reason": string, "duration": string, "tip": string, "type": string, "opentime": string, "lat": number|null, "lng": number|null, "menu": string|null, "best_time": string|null }] }],
  "budget": { "total": string, "per_person": string, "breakdown": { "숙박": string, "식사": string, "교통": string, "관광·체험": string } },
  "sport_tip": string,
  "tip": string,
  "local_food": { "dish": string, "desc": string, "where": string, "menu_tip": string },
  "change_summary": string
}

change_summary에 무엇을 어떻게 바꿨는지 한 문장으로 요약하세요.
JSON만 반환하세요.`;

  try {
    const { text, model } = await callGemini(apiKey, prompt);
    const raw = extractJSON(text);
    const updated = JSON.parse(raw);
    return NextResponse.json({ ok: true, course: updated, model });
  } catch (e: any) {
    return NextResponse.json({ ok: false, error: e.message }, { status: 500 });
  }
}
