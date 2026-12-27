## Multistage build: First stage fetches dependencies
FROM alpine:3.25 AS fetcher

# install ca-certificates, mailcap, and tini-static
RUN apk update && \
    apk --no-cache add ca-certificates mailcap tini-static

## Second stage: Use lightweight BusyBox image for final runtime environment
FROM busybox:1.38.0-musl

# Define non-root user UID and GID
ENV UID=1000
ENV GID=1000

# Create user group and user
RUN addgroup -g $GID user && \
    adduser -D -u $UID -G user user

# Set by buildx; GoReleaser (dockers_v2) puts each binary at
# $TARGETPLATFORM/filebrowser in the build context
ARG TARGETPLATFORM

# Copy binary, scripts, and configurations into image with proper ownership
COPY --chown=user:user $TARGETPLATFORM/filebrowser /bin/filebrowser
COPY --chown=user:user docker/common/ /
# docker/alpine/JSON.sh (used by healthcheck.sh) is an unmodified copy of
# https://github.com/dominictarr/JSON.sh at commit
# 0d5e5c77365f63809bf6e77ef44a1f34b0e05840 (MIT or Apache-2.0)
COPY --chown=user:user docker/alpine/ /
COPY --chown=user:user --from=fetcher /sbin/tini-static /bin/tini
COPY --from=fetcher /etc/ca-certificates.conf /etc/ca-certificates.conf
COPY --from=fetcher /etc/ca-certificates /etc/ca-certificates
COPY --from=fetcher /etc/mime.types /etc/mime.types
COPY --from=fetcher /etc/ssl /etc/ssl

# Create data directories, set ownership, and ensure healthcheck script is executable
RUN mkdir -p /config /database /srv && \
    chown -R user:user /config /database /srv \
    && chmod +x /healthcheck.sh

# Define healthcheck script
HEALTHCHECK --start-period=2s --interval=5s --timeout=3s CMD /healthcheck.sh

# Set the user, volumes and exposed ports
USER user

VOLUME /srv /config /database

EXPOSE 80

ENTRYPOINT [ "tini", "--", "/init.sh" ]
