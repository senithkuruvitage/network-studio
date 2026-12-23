#!/bin/sh
set -eu
cd "$(dirname "$0")"
dest="$HOME/.local/bin/network-studio"
install -Dm755 NetworkStudio "$dest"
mkdir -p "$HOME/.local/share/applications"
install -Dm644 mark.png "$HOME/.local/share/icons/network-studio.png"
entry="$HOME/.local/share/applications/network-studio.desktop"
cat > "$entry" <<END
[Desktop Entry]
Type=Application
Name=Network Studio
Comment=Inspect network traffic locally
Exec="$dest"
Icon=$HOME/.local/share/icons/network-studio.png
Terminal=false
Categories=Network;
END
if [ -d "$HOME/Desktop" ]; then
 install -m755 "$entry" "$HOME/Desktop/network-studio.desktop"
fi
echo 'Installed. Launch Network Studio from Applications.'
