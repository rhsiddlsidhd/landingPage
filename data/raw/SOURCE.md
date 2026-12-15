# ILO 직업별 생성형 AI 노출 데이터 출처

## 출처와 배포 위치

Gmyrek, P., Berg, J., Kamiński, K., Konopczyński, F., Ładna, A., Nafradi, B., Rosłaniec, K., Troszyński, M. 2025. Generative AI and Jobs: A Refined Global Index of Occupational Exposure. ILO Working Paper 140. Geneva: International Labour Office. © ILO. [DOI](https://doi.org/10.54394/HETP0387)

- 배포 저장소는 [pgmyrek/2025_GenAI_scores_ISCO08](https://github.com/pgmyrek/2025_GenAI_scores_ISCO08)이다.
- 배포 커밋은 `ce5fc25c2a0db2757c5bfa797c4cfc8b408431ea`이다.
- 원본 파일은 `Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx`이며 Git blob은 `559a54254f5acfb1f540ae5e6cec10818a58dcc5`이다.
- 원본을 받은 날짜는 2026-12-15이다.

## 라이선스와 변경 사항

라이선스는 [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/)이다. ILO를 출처로 밝히고 변경 여부를 표시한다. 업무 문장(`Task_ISCO`)을 한국어로 번역할 때는 아래 번역 면책 문구를 붙인다. 변환하거나 가공할 때는 아래 각색 면책 문구를 붙인다. 파생물에 ILO 이름·엠블럼·로고를 사용하지 않는다.

이번 작업에서는 XLSX를 CSV로 형식만 바꿨다. 셀 값은 저장된 원문 그대로 유지했다.

### 번역 면책 문구

> This is a translation of a copyrighted work of the International Labour Organization (ILO). This translation has not been prepared, reviewed or endorsed by the ILO and should not be considered an official ILO translation. The ILO disclaims all responsibility for its content and accuracy. Responsibility rests solely with the author(s) of the translation.

### 각색 면책 문구

> This is an adaptation of a copyrighted work of the International Labour Organization (ILO). This adaptation has not been prepared, reviewed or endorsed by the ILO and should not be considered an official ILO adaptation. The ILO disclaims all responsibility for its content and accuracy. Responsibility rests solely with the author(s) of the adaptation.

## 변환 절차

저장소 루트에서 다음 명령을 실행했다. `node -v` 출력은 `v24.17.0`이며 변환 스크립트는 Node.js 내장 모듈만 사용한다.

```sh
node scripts/convert-ilo-xlsx.mjs data/raw/Final_Scores_ISCO08_Gmyrek_et_al_2025.xlsx data/raw/Final_Scores_ISCO08_Gmyrek_et_al_2025.csv
```

## SHA-256과 데이터 검증

해시는 Node.js의 `node:crypto`로 계산했다.

| 파일 | SHA-256 |
| --- | --- |
| XLSX 원본 | `c1940b87e7293b1eb95b530b6d3da7cd806b61d217c4bff1e69372b2cff5c90a` |
| 변환 CSV | `5e2aeb4f2c34b57f19fa46a7d13d7f8346ab60ff2fbbebf7e26da214099c1e79` |

원본 `Sheet1`과 CSV는 각각 헤더를 제외하고 데이터 3,265행이며 행마다 21열이다. CSV에서 고유한 `ISCO_08` 값 427개를 집계했다. 같은 XLSX를 저장소 밖 임시 파일로 다시 변환해 두 CSV의 바이트가 일치함을 확인했다.
