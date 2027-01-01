#!/usr/bin/env bash

set -Eeuo pipefail
umask 027

BASE="/opt/shopnest"
RELEASES="$BASE/releases"
SHARED="$BASE/shared"
LOGS="$BASE/logs"
ENV_FILE="$SHARED/.env.production"

S3_BUCKET="shopnest-releases-893946677719-ap-south-1"
AWS_REGION="ap-south-1"
PROJECT="shopnest-production"

ACTION="${1:-}"
RELEASE_ID="${2:-}"
CHECKSUM="${3:-}"

log() {
    printf '[%s] %s\n' "$(date -u '+%Y-%m-%dT%H:%M:%SZ')" "$*"
}

die() {
    log "ERROR: $*"
    exit 1
}

if [[ "$EUID" -ne 0 ]]; then
    die "Run this script as root"
fi

mkdir -p "$RELEASES" "$LOGS"

LOG_FILE="$LOGS/deployment-$(date -u '+%Y%m%d-%H%M%S')-$$.log"

exec > >(tee -a "$LOG_FILE") 2>&1

exec 9>"$BASE/.deploy.lock"
flock -n 9 || die "Another deployment is running"

[[ -f "$ENV_FILE" ]] || die "Environment file missing"

validate_release_id() {
    [[ "$1" =~ ^[a-f0-9]{40}$ ]] ||
        die "Release ID must be a full 40-character Git SHA"
}

compose() {
    local release="$1"
    shift

    APP_VERSION="$release" \
    BACKEND_IMAGE="shopnest-backend:$release" \
    FRONTEND_IMAGE="shopnest-frontend:$release" \
    docker compose \
        --project-name "$PROJECT" \
        --project-directory "$RELEASES/$release" \
        --env-file "$ENV_FILE" \
        -f "$RELEASES/$release/docker-compose.yml" \
        "$@"
}

current_release() {
    if [[ -L "$BASE/current" ]]; then
        basename "$(readlink -f "$BASE/current")"
    fi
}

update_pointer() {
    local pointer="$1"
    local release="$2"

    ln -sfn "$RELEASES/$release" "$BASE/$pointer.tmp"
    mv -Tf "$BASE/$pointer.tmp" "$BASE/$pointer"
}

verify_release() {
    local release="$1"
    local directory="$RELEASES/$release"

    [[ -s "$directory/BUILD_COMMIT" ]] || return 1
    [[ "$(cat "$directory/BUILD_COMMIT")" == "$release" ]] || return 1

    [[ -s "$directory/docker-compose.yml" ]] || return 1
    [[ -s "$directory/backend/Dockerfile" ]] || return 1
    [[ -s "$directory/frontend/Dockerfile" ]] || return 1
    [[ -s "$directory/database/init.sql" ]] || return 1
}

health_check() {
    local release="$1"

    log "Checking application health"

    for attempt in $(seq 1 30); do

        if curl -fsS --max-time 5 \
            http://127.0.0.1/healthz > /dev/null &&
           curl -fsS --max-time 5 \
            http://127.0.0.1/api/health |
            jq -e --arg release "$release" \
            '.status == "healthy" and
             .database == "connected" and
             .version == $release' > /dev/null &&
           curl -fsS --max-time 5 \
            http://127.0.0.1/api/products |
            jq -e '.success == true and
                   (.data | type == "array")' > /dev/null; then

            if [[ "$(docker inspect \
                --format '{{.Config.Image}}' \
                shopnest-prod-backend)" == "shopnest-backend:$release" ]] &&
               [[ "$(docker inspect \
                --format '{{.Config.Image}}' \
                shopnest-prod-frontend)" == "shopnest-frontend:$release" ]]; then

                log "Application health checks passed"
                return 0
            fi
        fi

        log "Health check attempt $attempt/30"
        sleep 5
    done

    log "Application health checks failed"
    return 1
}

download_release() {
    local release="$1"
    local checksum="$2"
    local directory="$RELEASES/$release"

    [[ "$checksum" =~ ^[a-f0-9]{64}$ ]] ||
        die "Invalid SHA256 checksum"

    if [[ -d "$directory" ]]; then
        verify_release "$release" ||
            die "Existing release is invalid"

        [[ -f "$directory/.archive-sha256" ]] ||
            die "Existing release checksum record missing"

        [[ "$(cat "$directory/.archive-sha256")" == "$checksum" ]] ||
            die "Existing release checksum differs"

        chmod 644 "$directory/database/init.sql" ||
            die "Cannot correct database init file permissions"

        log "Verified release already exists"
        return 0
    fi

    local temp
    temp="$(mktemp -d "$RELEASES/.incoming.XXXXXX")"

    log "Downloading release $release from S3"

    if ! aws s3 cp \
        "s3://$S3_BUCKET/releases/$release/shopnest-release.tar.gz" \
        "$temp/release.tar.gz" \
        --region "$AWS_REGION" \
        --only-show-errors; then

        rm -rf "$temp"
        die "S3 download failed"
    fi

    if ! printf '%s  %s\n' "$checksum" "$temp/release.tar.gz" |
        sha256sum --check --status; then

        rm -rf "$temp"
        die "Release checksum verification failed"
    fi

    log "Release checksum verified"

    mkdir "$temp/content"

    if ! tar --no-same-owner --no-same-permissions \
        -xzf "$temp/release.tar.gz" \
        -C "$temp/content"; then

        rm -rf "$temp"
        die "Release extraction failed"
    fi

    if [[ ! -f "$temp/content/BUILD_COMMIT" ]] ||
       [[ "$(cat "$temp/content/BUILD_COMMIT")" != "$release" ]]; then

        rm -rf "$temp"
        die "Release commit identity mismatch"
    fi

    printf '%s\n' "$checksum" > "$temp/content/.archive-sha256"

    mv "$temp/content" "$directory"
    rm -rf "$temp"

    verify_release "$release" ||
        die "Release validation failed"

    chmod 644 "$directory/database/init.sql" ||
        die "Cannot correct database init file permissions"

    log "Release extracted successfully"
}

activate_release() {
    local release="$1"
    local old_release

    old_release="$(current_release)"

    verify_release "$release" ||
        die "Cannot activate invalid release"

    log "Activating release $release"

    if compose "$release" up \
        -d \
        --no-build \
        --wait \
        --wait-timeout 240 &&
        health_check "$release"; then

        if [[ -n "$old_release" && "$old_release" != "$release" ]]; then
            update_pointer previous "$old_release"
        fi

        update_pointer current "$release"

        log "Release activated successfully: $release"
        compose "$release" ps
        return 0
    fi

    log "Activation failed"

    if [[ -n "$old_release" && "$old_release" != "$release" ]]; then

        log "Attempting recovery to $old_release"

        if compose "$old_release" up \
            -d \
            --no-build \
            --wait \
            --wait-timeout 240 &&
            health_check "$old_release"; then

            log "Previous release restored successfully"
        else
            log "CRITICAL: Automatic recovery failed"
        fi
    else
        log "No distinct previous release available"
    fi

    return 1
}

deploy_release() {
    validate_release_id "$RELEASE_ID"

    download_release "$RELEASE_ID" "$CHECKSUM"

    log "Validating Docker Compose configuration"

    compose "$RELEASE_ID" config --quiet

    log "Building backend and frontend images"

    compose "$RELEASE_ID" --parallel 1 build backend frontend

    activate_release "$RELEASE_ID"
}

rollback_release() {
    validate_release_id "$RELEASE_ID"

    verify_release "$RELEASE_ID" ||
        die "Requested rollback release not found"

    docker image inspect \
        "shopnest-backend:$RELEASE_ID" > /dev/null ||
        die "Rollback backend image missing"

    docker image inspect \
        "shopnest-frontend:$RELEASE_ID" > /dev/null ||
        die "Rollback frontend image missing"

    log "Rolling back to $RELEASE_ID"

    activate_release "$RELEASE_ID"
}

show_status() {
    log "Current release: $(current_release)"

    if [[ -L "$BASE/previous" ]]; then
        log "Previous release: $(basename "$(readlink -f "$BASE/previous")")"
    else
        log "Previous release: none"
    fi

    docker ps --filter "name=shopnest-prod"

    log "Available releases:"
    find "$RELEASES" \
        -mindepth 1 \
        -maxdepth 1 \
        -type d \
        ! -name '.*' \
        -printf '%f\n'
}

case "$ACTION" in
    deploy)
        deploy_release
        ;;
    rollback)
        rollback_release
        ;;
    status)
        show_status
        ;;
    *)
        echo "Usage:"
        echo "  $0 deploy <commit-sha> <sha256>"
        echo "  $0 rollback <commit-sha>"
        echo "  $0 status"
        exit 2
        ;;
esac
