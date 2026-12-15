# Capitolul 13: imaginea Docker a serverului NestJS, construita in doua etape (multi-stage build).
# Contextul este RADACINA proiectului (monorepo): imaginea are nevoie de package-lock.json
# din radacina si de tipurile din shared/. Constructia: docker compose build api.

# Etapa 1, "build": pachetele serverului (si cele de dezvoltare: TypeScript, Nest CLI, Prisma),
# apoi "npm run build -w api" = prisma generate (prebuild) + compilarea in api/dist/.
FROM node:24-alpine AS build
WORKDIR /app
# intai doar fisierele package*.json: pasul "npm ci" se refoloseste din cache cat timp pachetele
# nu se schimba. -w api: doar pachetele serverului (si @estudent/shared, pentru tipuri);
# web/package.json lipseste intentionat, ca npm sa nu aduca pachetele interfetei.
COPY package.json package-lock.json ./
COPY api/package.json api/
COPY shared/package.json shared/
RUN npm ci -w api
COPY shared shared
COPY api api
RUN npm run build -w api

# Etapa 2, imaginea finala: doar pachetele de productie si codul compilat (fara sursele .ts,
# fara TypeScript si fara shared/: tipurile comune dispar la compilare).
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
COPY api/package.json api/
# --omit=dev: fara pachetele de dezvoltare (si fara @estudent/shared, folosit doar la compilare);
# --omit=optional: fara Prisma CLI si TypeScript, pe care @prisma/client le declara dependente
# "peer" optionale; noi le avem doar in devDependencies, deci la rulare nu sunt necesare
RUN npm ci -w api --omit=dev --omit=optional && npm cache clean --force
COPY --from=build /app/api/dist ./api/dist
# serverul nu ruleaza ca administrator (root), ci ca utilizatorul obisnuit "node"
USER node
WORKDIR /app/api
EXPOSE 3000
CMD ["node", "dist/main.js"]
