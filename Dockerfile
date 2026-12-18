FROM node:22-alpine
WORKDIR /app
COPY package.json ./
COPY src ./src
# No secrets baked in; APIFY_TOKEN is injected at runtime. Server starts and
# answers initialize/tools/list even without a token (tools/call then errors cleanly).
ENTRYPOINT ["node", "src/index.js"]
