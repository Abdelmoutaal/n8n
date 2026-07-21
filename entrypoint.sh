#!/bin/sh
chown -R node:node /home/node/.n8n
exec su -s /bin/sh node -c "n8n start"
