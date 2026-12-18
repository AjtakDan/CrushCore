#!/bin/zsh
cd -- "${0:A:h}"
if [[ -d "/Applications/Google Chrome.app" ]]; then
  /usr/bin/open -a "Google Chrome" "$PWD/dist/index.html"
else
  /usr/bin/open "$PWD/dist/index.html"
fi
