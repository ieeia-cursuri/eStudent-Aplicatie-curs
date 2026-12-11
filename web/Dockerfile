# Capitolul 13: imaginea Docker a interfetei: Vite construieste fisierele statice,
# iar nginx (un server web) le trimite browserului si redirectioneaza /api spre serverul NestJS.

# Etapa 1: build de productie (tsc -b && vite build) -> dist/ (HTML, JavaScript, CSS)
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# variabilele VITE_ sunt scrise in codul JavaScript ACUM, la build (modul production:
# fisierele .env si .env.production, nu .env.development)
RUN npm run build

# Etapa 2: doar nginx si fisierele construite; Node.js nu mai este necesar
FROM nginx:1.30-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
