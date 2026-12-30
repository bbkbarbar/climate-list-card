VER="0.2.5"
git tag -a "v${VER}" -m "Release v${VER}"
git push origin "v${VER}"
gh release create "v${VER}" --title "v${VER}" --generate-notes