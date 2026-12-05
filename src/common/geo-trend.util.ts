/**
 * GEO 주간 측정(scripts/geo-measure.ts) 집계 규칙.
 *
 * 핵심: API 오류(잔액 소진·키 만료·장애)로 실패한 회차는 "언급 0"이 아니라 "측정 없음"이다.
 * 실패 회차를 숫자로 비교하면 노출이 떨어진 것처럼 보이므로 비교·추세에서 뺀다.
 * 관리자 대시보드 AI 노출 추이 카드도 trend.json의 같은 기준(failed / ok)을 따른다.
 */
export interface GeoTrendPoint {
  date: string;
  mention: number;
  cited: number;
  ok: number;
  repeat?: number;
  rule?: string;
  /** 성공 문항이 기준 미만인 회차. 대시보드·비교에서 제외한다. */
  failed?: boolean;
}

/** 정상 회차로 인정하는 최소 성공 문항 수 (75%). */
export function geoMinOk(total: number): number {
  return Math.ceil(total * 0.75);
}

export function isValidGeoRun(p: Pick<GeoTrendPoint, 'ok' | 'failed'>, total: number): boolean {
  if (p.failed) return false;
  return (p.ok ?? total) >= geoMinOk(total);
}

/** date 이전(같은 날 제외)의 마지막 정상 회차. */
export function lastValidGeoRun(
  trend: GeoTrendPoint[],
  date: string,
  total: number,
): GeoTrendPoint | null {
  return [...trend].reverse().find((t) => t.date !== date && isValidGeoRun(t, total)) ?? null;
}

const sign = (n: number) => (n >= 0 ? `+${n}` : `${n}`);

/** 리포트 상단 "직전 측정 대비" 줄. 실패 회차는 숫자 비교를 하지 않는다. */
export function buildGeoDeltaLine(
  current: GeoTrendPoint,
  trend: GeoTrendPoint[],
  total: number,
  repeat: number,
): string {
  const prev = lastValidGeoRun(trend, current.date, total);

  if (!isValidGeoRun(current, total)) {
    const base = `측정 실패(성공 ${current.ok}/${total}) — 이번 회차 숫자는 집계·비교하지 않음`;
    return prev
      ? `${base}. 마지막 정상 측정: ${prev.date} (언급 ${prev.mention} · 인용 ${prev.cited})`
      : base;
  }

  if (!prev) return '첫 정상 측정 (비교 대상 없음)';

  let line = `직전 정상 측정(${prev.date}) 대비: 언급 ${sign(current.mention - prev.mention)} · 인용 ${sign(current.cited - prev.cited)}`;
  const partial: string[] = [];
  if (current.ok < total) partial.push(`이번 ${total - current.ok}건`);
  if ((prev.ok ?? total) < total) partial.push(`직전 ${total - prev.ok}건`);
  if (partial.length) {
    line += ` ※ 일부 문항 오류(${partial.join(', ')}) — 오류 문항은 미집계라 실제보다 낮게 잡혔을 수 있음`;
  }
  if ((prev.repeat ?? 1) !== repeat) {
    line += ` ※ 측정 방식 변경(반복 ${prev.repeat ?? 1}→${repeat}회) — 직접 비교 금지, 참고만`;
  }
  return line;
}
