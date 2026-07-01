FROM nginx:1.27-alpine

COPY nginx.http.conf /etc/nginx/templates/nginx.http.conf
COPY nginx.https.conf /etc/nginx/templates/nginx.https.conf
COPY docker-entrypoint.sh /docker-entrypoint.d/40-render-retail-pos-gateway.sh

RUN chmod +x /docker-entrypoint.d/40-render-retail-pos-gateway.sh
