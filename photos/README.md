# photos/ — 배경 사진 원본

파일 이름 = 배경 이름 (체크리스트: `00_필요한사진.md`). jpg/png/webp/avif, 갤럭시 RAW(DNG)도 됨.

1. `python scripts/crop_photos.py` → `photos/cropped/<이름>.png` (4:3, 800x600)
   - 세로 사진은 주제부가 들어오도록 사진별 자를 위치를 스크립트의 `SPEC`에 적어 둠. 새 사진은 가운데를 자름.
2. `pixelate.bat` 더블클릭 (= `npm run pixelate`) → `public/assets/bg/<이름>.png` (16색)

어느 장면에 어느 그림이 나오는지는 콘텐츠 JSON의 `background` 필드:
장소(places.json) 기본 → 씬·선택지·활동·아이템 규칙에 `background`가 있으면 그 그림.
