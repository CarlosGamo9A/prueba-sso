FROM node:18-alpine

WORKDIR /app
COPY package*.json ./
RUN npm install --production

COPY . .

ENV PORT=9778
EXPOSE 9778

CMD ["node", "src/server.js"]
