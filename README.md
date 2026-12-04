# 사다리 타기 (Ladder Game)

Flask로 만든 웹 사다리 타기 게임입니다.

## 주요 기능
- 참여자 인원수(2~20명) 입력 후 각 참여자 이름 입력
- 참여자별 결과(선택 사항) 입력
- 사다리 자동 생성 및 "결과 공개" 시 동시에 경로 애니메이션
- 최종 결과를 팝업창으로 표시
- 결과 공개와 함께 효과음 및 팡파레, 폭죽 이미지 연출

## 프로젝트 구조
```
AI_1204/
├─ app.py              # Flask 서버 (사다리 생성 로직, API)
├─ requirements.txt    # 의존성 목록
├─ vercel.json         # Vercel 배포 설정
├─ templates/
│   └─ index.html      # 메인 화면
└─ static/
    ├─ style.css       # 스타일
    └─ script.js       # 화면 동작, 사운드, 폭죽 효과
```

## 로컬 실행 방법 (VS Code)
1. 프로젝트 폴더를 VS Code로 엽니다.
2. 터미널을 열고 가상환경을 만듭니다 (선택).
   ```bash
   python -m venv venv
   venv\Scripts\activate
   ```
3. 의존성을 설치합니다.
   ```bash
   pip install -r requirements.txt
   ```
4. 서버를 실행합니다.
   ```bash
   python app.py
   ```
5. 브라우저에서 `http://127.0.0.1:5000` 에 접속합니다.

## 사용 방법
1. 인원수를 입력하고 **입력칸 만들기**를 누릅니다.
2. 각 참여자 이름과 결과를 입력하고 **사다리 만들기**를 누릅니다.
3. **결과 공개!**를 누르면 모든 경로가 동시에 내려가고 최종 결과 팝업이 뜹니다.

## 배포 (Vercel)
1. GitHub 저장소에 코드를 푸시합니다.
2. Vercel에서 해당 저장소를 Import 합니다.
3. `vercel.json` 설정에 따라 `app.py`가 Python 서버로 배포됩니다.
