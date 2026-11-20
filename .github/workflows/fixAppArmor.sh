#!/bin/sh
# Ubuntu 24.04 runners restrict unprivileged user namespaces via AppArmor, which
# prevents Chrome (Puppeteer) and Electron (draw.io) from starting their sandbox.
# Lifting the restriction globally avoids fragile per-binary profile path matching.
set -e
sudo sysctl -w kernel.apparmor_restrict_unprivileged_userns=0
