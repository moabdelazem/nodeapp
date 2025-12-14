FROM node:22-alpine 
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json .
RUN npm ci --omit=dev && npm cache clean --force
COPY . .
USER node
COPY --chown=node:node . .
EXPOSE 42000
CMD ["node", "src/index.js"]
ENTRYPOINT ["node", "src/index.js"]
