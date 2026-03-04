FROM artifactory.colruyt.int/bps/nginx:latest

COPY nginx.conf /etc/nginx/templates/default.conf.template

COPY --chown=root:root dist/carabot-ui/browser /usr/share/nginx/html
RUN chmod -R g=u /usr/share/nginx/html

