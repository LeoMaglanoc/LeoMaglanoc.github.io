FROM node:22-alpine AS test
WORKDIR /app
COPY assets/interactive/october-1962/ assets/interactive/october-1962/
COPY projects/october-1962/model.test.mjs projects/october-1962/
RUN node --test projects/october-1962/model.test.mjs

FROM node:22-alpine AS preview
WORKDIR /app
COPY --from=test /app/assets/interactive/october-1962/ assets/interactive/october-1962/
COPY projects/october-1962/preview.mjs projects/october-1962/
USER node
EXPOSE 8080
CMD ["node", "projects/october-1962/preview.mjs"]
