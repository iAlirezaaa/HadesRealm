#!/usr/bin/env bash
# GitHub's Linux browser job must actually have the native CSS minifier.
# npm can exit successfully even when an optional native package failed to install.
set -eu
for attempt in 1 2; do
  if npm ci --include=optional --fetch-retries=1 --fetch-timeout=60000 &&
    node -e "require('lightningcss').transform({filename:'probe.css',code:Buffer.from('a{color:red}'),minify:true})"; then
    exit 0
  fi
  if [ "$attempt" = 1 ]; then
    echo "::warning::Locked dependency install or native CSS probe failed; retrying clean npm ci once."
  fi
done
echo "::error::Locked browser dependencies or native CSS minifier unavailable."
exit 1
