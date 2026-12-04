/**
 * 여행 동선 최적화 유틸리티
 * Nearest Neighbor TSP: 각 슬롯에서 이전 위치로부터 가장 가까운 Spot을 선택
 */

export interface RoutingSpot {
  name: string;
  lat:  number;
  lng:  number;
}

/** Haversine 공식으로 두 좌표 간 거리(m) 계산 */
function haversine(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R    = 6_371_000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
    Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/**
 * Nearest Neighbor TSP — 슬롯별 최적 Spot 선택
 * @param slots      슬롯별 후보 Spot 배열 (인덱스 = 슬롯 순서)
 * @param startLat   출발점 위도 (대회장)
 * @param startLng   출발점 경도 (대회장)
 * @returns 각 슬롯에 배정된 최적 Spot (후보 없으면 null)
 */
export function optimizeRoute<T extends RoutingSpot>(
  slots:    T[][],
  startLat: number,
  startLng: number,
): (T | null)[] {
  let curLat = startLat;
  let curLng = startLng;
  const usedNames = new Set<string>();

  return slots.map(candidates => {
    if (!candidates || candidates.length === 0) return null;

    // 아직 선택되지 않은 후보 중 좌표가 있는 것
    const available = candidates.filter(c => !usedNames.has(c.name));
    const withCoords = available.filter(c => c.lat !== 0 && c.lng !== 0);

    let best: T | null = null;

    if (withCoords.length > 0) {
      // 현재 위치에서 가장 가까운 Spot 선택
      let minDist = Infinity;
      for (const c of withCoords) {
        const d = haversine(curLat, curLng, c.lat, c.lng);
        if (d < minDist) {
          minDist = d;
          best = c;
        }
      }
    } else if (available.length > 0) {
      // 좌표 없으면 순서 그대로
      best = available[0];
    } else {
      // 모두 사용됐으면 첫 번째 재사용
      best = candidates[0];
    }

    if (best) {
      usedNames.add(best.name);
      if (best.lat !== 0 && best.lng !== 0) {
        curLat = best.lat;
        curLng = best.lng;
      }
    }

    return best;
  });
}

/**
 * 미터 거리를 사람이 읽기 좋은 문자열로 변환
 */
export function formatDist(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)}m`;
  return `${(meters / 1000).toFixed(1)}km`;
}

/**
 * 두 Spot 간 거리(m) 계산 (UI 표시용)
 */
export function distBetween(a: RoutingSpot, b: RoutingSpot): number {
  return haversine(a.lat, a.lng, b.lat, b.lng);
}
