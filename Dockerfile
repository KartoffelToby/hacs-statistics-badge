FROM node:24-alpine
MAINTAINER "Tobias Haber <kontakt@t-haber.de>"
RUN mkdir -p /app
COPY . /app
WORKDIR /app
RUN npm ci --omit=dev
EXPOSE 3000
CMD ["node","index.js"]
