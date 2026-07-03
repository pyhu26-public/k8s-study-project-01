
# 미니 프로젝트 #1 — Express 앱 kind 배포

> **Week 1 D7 (2026-05-12)** 산출물
> **목표**: Node.js Express 앱을 직접 빌드 → kind 클러스터에 배포 → 호스트 브라우저에서 접근

![alt text](image-1.png)

---

## 학습 포인트

- Docker 이미지 빌드 → kind에 로드 (registry 없이)
- Deployment + Service + Ingress 조합
- 라벨/셀렉터 매칭의 실제 동작
- 호스트 ↔ kind 컨트롤플레인 네트워크 흐름

---

## 디렉토리 구조

```
01-express-app/
├── README.md            ← 이 파일
├── app/
│   ├── package.json
│   ├── server.js
│   └── Dockerfile
└── k8s/
    ├── deployment.yaml
    ├── service.yaml
    └── ingress.yaml
```

---

## 1단계 — 앱 코드

`app/server.js`:

```javascript
const express = require('express');
const os = require('os');
const app = express();
const PORT = process.env.PORT || 3000;

app.get('/', (req, res) => {
  res.json({
    message: 'Hello from Express',
    pod: os.hostname(),
    time: new Date().toISOString(),
  });
});

app.get('/healthz', (req, res) => res.send('OK'));

app.listen(PORT, () => console.log(`listening on ${PORT}`));
```

`app/package.json`:

```json
{
  "name": "express-app",
  "version": "1.0.0",
  "main": "server.js",
  "dependencies": {
    "express": "^4.19.2"
  },
  "scripts": {
    "start": "node server.js"
  }
}
```

`app/Dockerfile`:

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY server.js ./
EXPOSE 3000
CMD ["npm", "start"]
```

---

## 2단계 — 이미지 빌드 + kind 로드

```bash
cd app

# 빌드
docker build -t express-app:1.0 .

# kind에 로드 (kind는 별도 도커 데몬이라 푸시 필요)
kind load docker-image express-app:1.0 --name k8s-lab

# 로드 확인
docker exec -it k8s-lab-control-plane crictl images | grep express-app
```

---

## 3단계 — K8s 매니페스트

`k8s/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: express-app
spec:
  replicas: 3
  selector:
    matchLabels:
      app: express-app
  strategy:
    type: RollingUpdate
    rollingUpdate:
      maxSurge: 1
      maxUnavailable: 0
  template:
    metadata:
      labels:
        app: express-app
    spec:
      containers:
        - name: app
          image: express-app:1.0
          imagePullPolicy: IfNotPresent
          ports:
            - containerPort: 3000
          readinessProbe:
            httpGet:
              path: /healthz
              port: 3000
            initialDelaySeconds: 2
          livenessProbe:
            httpGet:
              path: /healthz
              port: 3000
            initialDelaySeconds: 5
            periodSeconds: 10
          resources:
            requests:
              cpu: 50m
              memory: 64Mi
            limits:
              cpu: 200m
              memory: 256Mi
```

`k8s/service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: express-app
spec:
  selector:
    app: express-app
  ports:
    - port: 80
      targetPort: 3000
```

`k8s/ingress.yaml`:

```yaml
apiVersion: networking.k8s.io/v1
kind: Ingress
metadata:
  name: express-app
spec:
  ingressClassName: nginx
  rules:
    - host: localhost
      http:
        paths:
          - path: /express
            pathType: Prefix
            backend:
              service:
                name: express-app
                port:
                  number: 80
```

---

## 4단계 — 배포 + 검증

```bash
cd ../k8s
kubectl apply -f .

# 상태 확인
kubectl get all
kubectl get ingress

# 접근 (Phase 0에서 80:80 포트 매핑)
curl localhost/express
# {"message":"Hello from Express","pod":"express-app-xxxx","time":"..."}

# 여러 번 호출하여 다른 Pod 응답 확인 (라운드로빈)
for i in {1..6}; do curl -s localhost/express | jq -r .pod; done
```

> [!info] 이윤-라운드로빈 확인 shell
> ![alt text](image.png)

---

## 5단계 — 롤링 업데이트 시연

```bash
# server.js 내 메시지 변경 후
docker build -t express-app:2.0 ./app
kind load docker-image express-app:2.0 --name k8s-lab

# Deployment 이미지 변경
kubectl set image deploy/express-app app=express-app:2.0 --record
kubectl rollout status deploy/express-app

# 무중단 확인
while true; do curl -s localhost/express | jq -r .message; sleep 0.5; done
```

## 6단계 -- pod 1개 강제 삭제 후 재성성 확인

```bash
# pod 1개 강제 삭제
kubectl delete pod [pod 이름]
# pod 1개 자동 재생성 확인
kubectl get pods -w # -w : watch mode, pod 상태 변화를 지켜보는 옵션
```

---

## 체크리스트

- [ ] 이미지 빌드 + kind 로드 성공
- [ ] Deployment 3 replicas 모두 Running
- [ ] Service Endpoints에 3개 IP
- [ ] Ingress로 호스트에서 접근 성공
- [ ] 롤링 업데이트 무중단 확인
- [ ] 의도적으로 Pod 1개 삭제 → 자동 재생성 확인

---

## 정리 (학습 종료 시)

```bash
# k8s deployment 삭제 (pod, replicaset 객체는 같이 삭제됨)
kubectl get deployment
kubectl delete [deployment 이름]
# k8s service, ingress 삭제
kubectl get service
kubectl delete [service 이름]
kubectl get ingress
kubectl delete [ingress 이름]
# k8s에 로드된 docker image 삭제
docker exec -it k8s-lab-control-plane crictl images
docker exec -it k8s-lab-control-plane crictl rmi [이미지이름]
# docker image 삭제
docker rmi express-app:1.0 express-app:2.0
```


