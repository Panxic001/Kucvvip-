# Build the existing Express + Vite application without changing its source.
FROM node:20-bookworm-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --include=dev
COPY . .
RUN npm run build

# Keep the runtime image small while retaining every production dependency.
FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV PORT=5000
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY --from=build /app/shared ./shared
RUN mkdir -p /app/uploads/deposit-proofs && chown -R node:node /app
USER node
EXPOSE 5000
CMD ["npm", "start"]
