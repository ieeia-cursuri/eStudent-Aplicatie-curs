# Capitolul 13: imaginea Docker a interfetei: Vite construieste fisierele statice,
# iar nginx (un server web) le trimite browserului si redirectioneaza /api spre serverul NestJS.
# Contextul este RADACINA proiectului (monorepo), ca la api/Dockerfile.

# Etapa 1: build de productie (tsc -b && vite build) -> web/dist/ (HTML, JavaScript, CSS)
FROM node:24-alpine AS build
WORKDIR /app
# doar pachetele interfetei (-w web) si tipurile comune; api/package.json lipseste intentionat
COPY package.json package-lock.json ./
COPY web/package.json web/
COPY shared/package.json shared/
RUN npm ci -w web
# shared/: tsc -b verifica tipurile comune; in JavaScript-ul construit nu ajunge nimic din ele
COPY shared shared
COPY web web
# variabilele VITE_ sunt scrise in codul JavaScript ACUM, la build (modul production:
# fisierele .env si .env.production, nu .env.development)
RUN npm run build -w web

# Etapa 2: doar nginx si fisierele construite; Node.js nu mai este necesar
FROM nginx:1.30-alpine
COPY web/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/web/dist /usr/share/nginx/html
