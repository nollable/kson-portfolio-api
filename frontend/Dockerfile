# Frontend: bygg med Node, servera med nginx som även proxar /api till backend.
# Node körs på byggmaskinens egen arkitektur (ingen QEMU-emulering i CI): dist-filerna är desamma för alla processorer.
FROM --platform=$BUILDPLATFORM node:22-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:1.27-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 80
