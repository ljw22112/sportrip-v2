/**
 * 날씨 예보 API — Open-Meteo (무료, API키 불필요)
 * GET /api/weather?lat=37.5&lng=127.0&date=2026-12-21
 *
 * date 기준 전날·당일·다음날 3일 예보 반환
 * WMO Weather Code → 한국어 날씨 + 실내/실외 추천 여부
 */
import { NextRequest, NextResponse } from 'next/server';

// WMO Weather Interpretation Code
const WMO: Record<number, { text: string; icon: string; indoor: boolean }> = {
  0:  { text: '맑음',          icon: '☀️',  indoor: false },
  1:  { text: '대체로 맑음',   icon: '🌤️', indoor: false },
  2:  { text: '부분 흐림',     icon: '⛅',  indoor: false },
  3:  { text: '흐림',          icon: '☁️',  indoor: false },
  45: { text: '안개',          icon: '🌫️', indoor: false },
  48: { text: '결빙 안개',     icon: '🌫️', indoor: false },
  51: { text: '이슬비',        icon: '🌦️', indoor: true  },
  53: { text: '이슬비',        icon: '🌦️', indoor: true  },
  55: { text: '강한 이슬비',   icon: '🌧️', indoor: true  },
  61: { text: '비',            icon: '🌧️', indoor: true  },
  63: { text: '비',            icon: '🌧️', indoor: true  },
  65: { text: '강한 비',       icon: '⛈️', indoor: true  },
  71: { text: '눈',            icon: '🌨️', indoor: true  },
  73: { text: '눈',            icon: '🌨️', indoor: true  },
  75: { text: '강한 눈',       icon: '❄️',  indoor: true  },
  77: { text: '싸락눈',        icon: '🌨️', indoor: true  },
  80: { text: '소나기',        icon: '🌦️', indoor: true  },
  81: { text: '소나기',        icon: '🌧️', indoor: true  },
  82: { text: '강한 소나기',   icon: '⛈️', indoor: true  },
  85: { text: '눈 소나기',     icon: '🌨️', indoor: true  },
  86: { text: '강한 눈 소나기',icon: '❄️',  indoor: true  },
  95: { text: '뇌우',          icon: '⛈️', indoor: true  },
  96: { text: '뇌우+우박',     icon: '⛈️', indoor: true  },
  99: { text: '강한 뇌우+우박',icon: '⛈️', indoor: true  },
};

function offsetDate(date: string, days: number): string {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const lat  = searchParams.get('lat');
  const lng  = searchParams.get('lng');
  const date = searchParams.get('date'); // YYYY-MM-DD

  if (!lat || !lng || !date) {
    return NextResponse.json({ error: '파라미터 필요: lat, lng, date' }, { status: 400 });
  }

  const startDate = offsetDate(date, -1); // 전날
  const endDate   = offsetDate(date, +1); // 다음날

  try {
    const url = new URL('https://api.open-meteo.com/v1/forecast');
    url.searchParams.set('latitude',        lat);
    url.searchParams.set('longitude',       lng);
    url.searchParams.set('daily',           'weathercode,precipitation_sum,temperature_2m_max,temperature_2m_min');
    url.searchParams.set('timezone',        'Asia/Seoul');
    url.searchParams.set('start_date',      startDate);
    url.searchParams.set('end_date',        endDate);

    const res = await fetch(url.toString(), { next: { revalidate: 3600 } });
    if (!res.ok) throw new Error(`Open-Meteo HTTP ${res.status}`);

    const json  = await res.json();
    const daily = json.daily;

    if (!daily?.time) throw new Error('응답 구조 오류');

    const labels = ['전날', '대회 당일', '다음날'];
    const result = daily.time.map((d: string, i: number) => {
      const code = daily.weathercode[i] ?? 0;
      const wmo  = WMO[code] ?? { text: '알 수 없음', icon: '❓', indoor: false };
      return {
        date:     d,
        label:    labels[i] || d,
        text:     wmo.text,
        icon:     wmo.icon,
        indoor:   wmo.indoor,
        temp_max: Math.round(daily.temperature_2m_max[i] ?? 0),
        temp_min: Math.round(daily.temperature_2m_min[i] ?? 0),
        precip:   Math.round((daily.precipitation_sum[i] ?? 0) * 10) / 10,
      };
    });

    // 실내 추천 여부 요약
    const hasRain = result.some((r: any) => r.indoor);

    return NextResponse.json({ forecasts: result, hasRain }, {
      headers: { 'Cache-Control': 's-maxage=3600, stale-while-revalidate=1800' },
    });

  } catch (err: any) {
    console.error('날씨 API 오류:', err.message);
    return NextResponse.json({ forecasts: [], hasRain: false, error: err.message });
  }
}
