#!/usr/bin/env bash
# Full checks of the repository, the same commands CI runs
# (.github/workflows/maven-build.yml for the backend, .travis.yml for the client).
set -eo pipefail
cd "$(dirname "$0")/.."

echo "== Backend: build and unit tests"
./mvnw -B install -Djacoco.skip=true -DdisableXmlReport=true

echo "== Client: install, unit tests, production build"
cd client
npm ci --no-audit --no-fund
CI=true npx jest --ci
npm run build:prod

echo "== Client: browser tests (start their own backend and dev server)"
# browsers come from the image when PLAYWRIGHT_BROWSERS_PATH points to them, otherwise install Chromium
if [ -z "$PLAYWRIGHT_BROWSERS_PATH" ]; then npx playwright install chromium; fi
CI=true npx playwright test
