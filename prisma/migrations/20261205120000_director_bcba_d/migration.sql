-- 원장 자격 표기 BCBA → BCBA-D (데이터 전용, 추가 전용 규칙 유지)
-- 시드 원문과 정확히 일치하는 값만 바꾼다. 관리자 페이지에서 이미 수정한 값은 건드리지 않는다.

UPDATE "director"
SET "role" = '원장 · BCBA-D', "updated_at" = NOW()
WHERE "id" = 'singleton' AND "role" = '원장 · BCBA';

UPDATE "director" d
SET "certifications" = (
      SELECT jsonb_agg(
               CASE WHEN e->>'code' = 'BCBA'
                    THEN jsonb_build_object('code', 'BCBA-D',
                                            'desc', 'Board Certified Behavior Analyst-Doctoral · 박사급 국제공인행동분석가')
                    ELSE e END
               ORDER BY ord)
      FROM jsonb_array_elements(d."certifications") WITH ORDINALITY AS t(e, ord)
    ),
    "updated_at" = NOW()
WHERE d."id" = 'singleton'
  AND jsonb_typeof(d."certifications") = 'array'
  AND d."certifications" @> '[{"code": "BCBA"}]'::jsonb;

UPDATE "hero_slides"
SET "subtitle" = 'BCBA-D 자격을 갖춘 원장이 직접 관찰하고 설계하는 개별중재 프로그램.', "updated_at" = NOW()
WHERE "subtitle" = 'BCBA 자격을 갖춘 원장이 직접 관찰하고 설계하는 개별중재 프로그램.';
