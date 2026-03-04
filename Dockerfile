FROM node:lts AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM node:lts AS runtime
WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production
COPY --from=build /app/dist ./dist
# Required so preview server can read allowedHosts (e.g. hjacke.com) from astro.config.mjs
COPY --from=build /app/astro.config.mjs ./
COPY --from=build /app/svelte.config.js ./

ENV HOST=0.0.0.0
ENV PORT=8080
EXPOSE 8080

CMD ["npm", "run", "preview", "--", "--host", "0.0.0.0", "--port", "8080"]
