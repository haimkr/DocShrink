# Notes for Claude

A free tool that shrinks and splits PDF files in the browser. See [README.md](README.md).

- **This repo is public**, and every push to `main` publishes the live site.
- Files that users open must never leave the browser.

## GitHub security services (all on since 2026-12-25)

- Secret scanning and push protection. Never bypass a blocked push: remove the secret.
- CodeQL code scanning (default setup, no workflow file).
- Dependabot alerts and security updates. They see `package.json` but not the exact versions in
  `bun.lock`, so `.github/dependabot.yml` also opens one grouped update a month.
- Private vulnerability reporting.

Before a release, look at the open alerts in the repo's Security tab. Build and try the site before
merging a Dependabot pull request. The scans do not find names, emails or local paths, so check for
those before every push.
