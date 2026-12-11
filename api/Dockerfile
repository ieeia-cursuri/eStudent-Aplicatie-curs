# Capitolul 13: imaginea Docker a serverului NestJS, construita in doua etape (multi-stage build).

# Etapa 1, "build": toate pachetele (si cele de dezvoltare: TypeScript, Nest CLI, Prisma),
# apoi "npm run build" = prisma generate (prebuild) + compilarea in dist/.
FROM node:24-alpine AS build
WORKDIR /app
# intai doar package*.json: pasul "npm ci" se refoloseste din cache cat timp pachetele nu se schimba
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
RUN npm run build

# Etapa 2, imaginea finala: doar pachetele de productie si codul compilat (fara sursele .ts,
# fara TypeScript si fara teste), deci o imagine mai mica si cu mai putine programe in ea.
FROM node:24-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY package.json package-lock.json ./
# --omit=optional: fara Prisma CLI si TypeScript, pe care @prisma/client le declara dependente
# "peer" optionale; noi le avem doar in devDependencies, deci la rulare nu sunt necesare
RUN npm ci --omit=dev --omit=optional && npm cache clean --force
COPY --from=build /app/dist ./dist
# serverul nu ruleaza ca administrator (root), ci ca utilizatorul obisnuit "node"
USER node
EXPOSE 3000
CMD ["node", "dist/main.js"]
