# Ubuntu + Microsoft 365 enterprise workstation guide

A validated Ubuntu 24.04 LTS reference for Microsoft Entra ID Join, Intune enrollment, authd desktop sign-in, Microsoft Edge, Microsoft 365 web applications, remote Windows access, and enterprise development tools.

## Highlights

- Uses the stable Microsoft production repository and documents the Ubuntu 24.04 Identity Broker 3.0.4 package validated on 2026-12-16.
- Provides both direct `.deb` and signed APT-repository installation paths for Microsoft Edge.
- Separates Identity Broker/Intune device enrollment from optional Canonical authd desktop sign-in.
- Links key instructions to official Microsoft, Canonical, GNOME, and upstream documentation in bordered proof cards.

## Validation notes

The guide was prepared from the user-supplied `ubuntu-microsoft-365-guide.html` file. Package metadata was inspected from the official `packages.microsoft.com` repositories in a temporary location. No Microsoft package was installed and no host package configuration was changed during validation.
