# Releasing

This repository is set up to publish Windows releases from GitHub tags.

## One-time repository setup

1. Create your own GitHub repository and push this code there.
2. Add these repository secrets:
- `TAURI_SIGNING_PRIVATE_KEY`
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` (optional if key is encrypted)
3. Ensure `src-tauri/tauri.conf.json` contains the matching updater public key.

## Release checklist

1. Run local checks:
```bash
bun run test --run
bun run build
cargo check --manifest-path src-tauri/Cargo.toml
```
2. Ensure the same version is set in:
- `package.json`
- `src-tauri/Cargo.toml`
- `src-tauri/tauri.conf.json`
3. Commit and push your changes.
4. Create and push a tag:
```bash
git tag vX.Y.Z
git push origin vX.Y.Z
```

The `publish.yml` workflow builds, signs, and publishes the release assets and updater metadata.

## Manual release (optional)

You can run the publish workflow manually from GitHub Actions using `workflow_dispatch` and provide a tag like `v0.1.1`.
