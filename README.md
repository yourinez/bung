# 붕어빵 틀 앞에 서게 된 사람들

타이포그래피와 스크롤로 인터뷰 발언을 전달하는 인터랙티브 저널리즘 인트로입니다. 별도 패키지 설치나 빌드 없이 HTML, CSS, JavaScript로 실행됩니다.

## 실행

이 폴더에서 다음 명령을 실행한 뒤 http://localhost:4173 에 접속합니다.

```sh
python3 -m http.server 4173
```

## 구성

- `index.html`: 네 개의 인터뷰 인용문, 기사 질문, 첫 인물 캡션
- `style.css`, `script.js`: 스크롤과 동기화된 밑줄, 명암 전환, 질문 배치와 인물 포커스
- `images/bungeoppang-sales.png`: 인물 소개를 위한 붕어빵 이미지

스크롤 위치만으로 화면 상태를 계산하므로 반대 방향으로 스크롤해도 같은 장면으로 돌아갑니다. 시스템에서 모션 줄이기를 켜면 전환 장면의 지지직 효과를 끕니다. 실제 취재 본문은 인트로 다음에 이어 붙일 수 있습니다.

붕어빵 이미지는 내장 ImageGen으로 제작했습니다.

> Photorealistic editorial cutout photograph of one Korean bungeoppang fish-shaped baked street pastry, viewed nearly from above, horizontal head left and fan tail right, authentic embossed fish scales and fin, irregular golden-brown crisp baked surface, soft neutral daylight, understated newspaper food photography. One whole pastry filling the frame with margin, sitting on genuinely transparent background, no other objects, no props, no lettering, no cast shadow.
