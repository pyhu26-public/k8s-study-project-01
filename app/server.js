const express = require('express'); // Express 웹 프레임워크
const os = require('os');           // 호스트명 등 OS 정보 제공
const app = express();
const PORT = process.env.PORT || 3000; // 환경변수 PORT가 없으면 기본값 3000 사용

// 루트 엔드포인트: 서버 메시지, Pod 이름, 현재 시각을 JSON으로 반환
app.get('/', (req, res) => {
  res.json({
    message: 'Hello from Express',
    pod: os.hostname(),          // Kubernetes Pod 이름 (컨테이너 호스트명)
    time: new Date().toISOString(), // 현재 시각 (ISO 8601 형식)
  });
});

// 헬스체크 엔드포인트: Kubernetes liveness/readiness probe에서 사용
app.get('/healthz', (req, res) => res.send('OK'));

// 서버 시작
app.listen(PORT, () => console.log(`listening on ${PORT}`));
