FROM node:24-bookworm-slim
WORKDIR /app
COPY --chown=node:node .container/api.cjs ./
COPY --chown=node:node node_modules/stockfish/bin/stockfish-19-lite-single.* ./node_modules/stockfish/bin/
COPY --chown=node:node node_modules/stockfish/Copying.txt ./node_modules/stockfish/
USER node
EXPOSE 3000
CMD ["node", "api.cjs"]
