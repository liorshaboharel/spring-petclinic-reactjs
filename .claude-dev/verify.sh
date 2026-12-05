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
CI=true npx playwright test
