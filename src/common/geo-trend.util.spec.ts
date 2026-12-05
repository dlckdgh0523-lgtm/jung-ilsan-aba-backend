import { buildGeoDeltaLine, GeoTrendPoint, isValidGeoRun, lastValidGeoRun } from './geo-trend.util';

const T = 20;
const pt = (date: string, mention: number, ok = 20, extra: Partial<GeoTrendPoint> = {}) => ({
  date,
  mention,
  cited: 0,
  ok,
  repeat: 2,
  ...extra,
});

describe('geo-trend.util', () => {
  it('성공 15/20 미만이거나 failed 표시된 회차는 무효', () => {
    expect(isValidGeoRun({ ok: 15 }, T)).toBe(true);
    expect(isValidGeoRun({ ok: 14 }, T)).toBe(false);
    expect(isValidGeoRun({ ok: 20, failed: true }, T)).toBe(false);
  });

  it('직전 비교 대상은 실패 회차를 건너뛴 마지막 정상 회차', () => {
    const trend = [pt('2026-11-16', 9), pt('2026-11-23', 6, 16), pt('2026-11-30', 0, 0)];
    expect(lastValidGeoRun(trend, '2026-12-07', T)?.date).toBe('2026-11-23');
  });

  it('전부 실패한 회차는 감소로 계산하지 않는다 (11/30 회귀)', () => {
    const trend = [pt('2026-11-16', 9), pt('2026-11-23', 6, 16)];
    const line = buildGeoDeltaLine(pt('2026-11-30', 0, 0), trend, T, 2);
    expect(line).toContain('측정 실패(성공 0/20)');
    expect(line).toContain('마지막 정상 측정: 2026-11-23');
    expect(line).not.toMatch(/언급 -\d/);
  });

  it('실패 다음 주 정상 회차는 실패 이전 정상 회차와 비교한다', () => {
    const trend = [pt('2026-11-16', 9), pt('2026-11-30', 0, 0, { failed: true })];
    expect(buildGeoDeltaLine(pt('2026-12-07', 10), trend, T, 2)).toBe(
      '직전 정상 측정(2026-11-16) 대비: 언급 +1 · 인용 +0',
    );
  });

  it('일부 문항 오류가 있으면 낮게 잡혔을 수 있다고 표시', () => {
    const line = buildGeoDeltaLine(pt('2026-11-23', 6, 16), [pt('2026-11-16', 9)], T, 2);
    expect(line).toContain('언급 -3');
    expect(line).toContain('일부 문항 오류(이번 4건)');
  });

  it('정상 비교 대상이 없으면 첫 정상 측정', () => {
    expect(buildGeoDeltaLine(pt('2026-11-30', 5), [pt('2026-11-23', 0, 0)], T, 2)).toBe(
      '첫 정상 측정 (비교 대상 없음)',
    );
  });
});
