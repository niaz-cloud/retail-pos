#!/bin/sh
set -eu

HTTP_TEMPLATE="/etc/nginx/templates/nginx.http.conf"
HTTPS_TEMPLATE="/etc/nginx/templates/nginx.https.conf"
TARGET_CONFIG="/etc/nginx/conf.d/default.conf"
CERT_PATH="/etc/nginx/certs/fullchain.pem"
KEY_PATH="/etc/nginx/certs/privkey.pem"

ENABLE_TLS_VALUE="${ENABLE_TLS:-false}"

if [ "$ENABLE_TLS_VALUE" = "true" ] && [ -f "$CERT_PATH" ] && [ -f "$KEY_PATH" ]; then
  cp "$HTTPS_TEMPLATE" "$TARGET_CONFIG"
  echo "Retail POS gateway: TLS enabled"
else
  cp "$HTTP_TEMPLATE" "$TARGET_CONFIG"
  echo "Retail POS gateway: TLS disabled, serving HTTP only"
fi
