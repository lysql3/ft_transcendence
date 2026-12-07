#!/bin/sh
set -eu

endpoint=$1
seed_dir=$2
response=$(mktemp)
trap 'rm -f "$response"' EXIT

for payload in "$seed_dir"/*.json; do
    if [ ! -f "$payload" ]; then
        printf 'No seed payloads found in %s\n' "$seed_dir" >&2
        exit 1
    fi

    slug=${payload##*/}
    slug=${slug%.json}

    status=$(curl --silent --show-error --max-time 30 \
        --output "$response" --write-out '%{http_code}' \
        --header 'Content-Type: application/json' \
        --data-binary "@$payload" "$endpoint")

    if [ "$status" = 201 ]; then
        printf 'Created problem %s\n' "$slug"
    elif [ "$status" = 400 ] &&
        grep -Fq "Slug \\\"$slug\\\" already exists" "$response"; then
        printf 'Problem %s already exists\n' "$slug"
    else
        printf 'Failed to seed %s (HTTP %s)\n' "$slug" "$status" >&2
        cat "$response" >&2
        exit 1
    fi
done
