# Flappy Photos publish bundle

This folder is a minimal static site. It can be copied to a GitHub Pages branch
or served from another static host.

## Build a release

From the project root:

```sh
./tools/publish-release.sh
```

PowerShell:

```powershell
pwsh -NoProfile -File tools/publish-release.ps1
```

Windows CMD:

```bat
tools\publish-release.cmd
```

The first build creates a release keystore under the user's home directory,
outside the repository. It uses the same key for future update-compatible APKs.
Back up the keystore and properties file securely. Never commit them.

The script produces:

- `apk/flappy-photos-v<version>.apk`;
- `CHECKSUMS.sha256`;
- `SIGNATURE.txt`;
- `index.html`;
- the app icon and this README.

## Publish

GitHub Pages can publish a branch root or `/docs`. Follow the repository's
chosen Pages source and upload or copy the contents of this folder. The APK link
in `index.html` is relative, so no repository URL is hard-coded.

Official reference:
`https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site`

## Verify before sharing

```sh
sha256sum -c CHECKSUMS.sha256
```

The page displays the same SHA-256 value. Android requires every APK to be
signed. Keep the private key outside the publish folder.

