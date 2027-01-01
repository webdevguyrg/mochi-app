#!/bin/sh
# Puts a version made from each file's contents in its address, so browsers never mix a new page with an old copy.
# Run it before every commit that changes a stylesheet or a script.
set -eu
cd "$(dirname "$0")"
version() { shasum "$1" | cut -c1-8; }
sed -i.bak -E "s/(\"(\.\.\/)?style\.css)(\?v=[0-9a-f]+)?\"/\1?v=$(version style.css)\"/; s/(\"script\.js)(\?v=[0-9a-f]+)?\"/\1?v=$(version script.js)\"/; s/(\"header\.js)(\?v=[0-9a-f]+)?\"/\1?v=$(version header.js)\"/; s/(\"horizon\.js)(\?v=[0-9a-f]+)?\"/\1?v=$(version horizon.js)\"/; s/(\"beta\.css)(\?v=[0-9a-f]+)?\"/\1?v=$(version beta/beta.css)\"/" index.html beta/index.html privacy/index.html
rm index.html.bak beta/index.html.bak privacy/index.html.bak
