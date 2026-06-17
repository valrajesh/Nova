FROM artifactory.colruyt.int/bps/nginx:2026-06-10

COPY nginx.conf /etc/nginx/templates/default.conf.template

COPY --chown=root:root dist/carabot-ui/browser /usr/share/nginx/html
RUN chmod -R g=u /usr/share/nginx/html

