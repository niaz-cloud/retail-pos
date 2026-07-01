# Gateway Certificates

To enable HTTPS on the Retail POS gateway, place these files in this folder:

- `fullchain.pem`
- `privkey.pem`

Expected container path:

- `/etc/nginx/certs/fullchain.pem`
- `/etc/nginx/certs/privkey.pem`

The gateway switches to HTTPS only when both files exist and `ENABLE_TLS=true` is set in `docker-compose.prod.yml` or your environment.

If TLS is not enabled, the gateway serves plain HTTP on port `80`.
