# Node.js 20 Alpine 베이스 이미지 사용 (가벼운 리눅스 배포판)
FROM node:20-alpine

# 컨테이너 내 작업 디렉토리를 /app으로 설정
WORKDIR /app

# 호스트의 package.json을 컨테이너의 현재 디렉토리로 복사
COPY package.json ./

# 개발 의존성을 제외하고 프로덕션 의존성만 설치
RUN npm install --omit=dev

# 호스트의 server.js를 컨테이너의 현재 디렉토리로 복사
COPY server.js ./

# 컨테이너가 3000번 포트에서 수신 대기함을 선언
EXPOSE 3000

# 컨테이너 시작 시 npm start 명령어 실행
CMD ["npm", "start"]

#test 이미지 만들기
#docker build: 도커 이미지를 빌드하는 명령어
#-t express-app: 이미지에 태그 이름을 지정 (express-app)
#.: 현재 디렉토리의 Dockerfile을 사용하여 빌드
#wsl + window docker desktop 으로 구성된 경우에는 docker desktop 먼저 실행해야함

#docker build -t express-app .

#test 실행
#docker run: 도커 컨테이너를 실행하는 명령어
#-p 3000:3000: 포트 포워딩 설정 (호스트의 3000번 포트 → 컨테이너의 3000번 포트)
#express-app: 실행할 이미지 이름

#docker run -p 3000:3000 express-app

# 실행 중인 컨테이너 목록 확인
#docker ps

# 특정 컨테이너 중지
#docker stop <container_id 또는 container_name>

# 특정 컨테이너 삭제
#docker rm <container_id 또는 container_name>

# 중지 + 삭제 한번에
#docker rm -f <container_id 또는 container_name>

# 중지된 모든 컨테이너 삭제
#docker container prune

# 이미지 목록 확인
#docker images

# 특정 이미지 삭제
#docker rmi <image_id 또는 image_name:tag>