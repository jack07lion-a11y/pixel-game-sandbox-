#!/usr/bin/env bash
# Artifact тайёр кардан: dist -> pub/ (game.html, music.mp4, logo.png, *.b64.txt, earth_*) ва shell.html-ро бо андозаҳои нав.
# Баъд Artifact-ро бо инструменти `Artifact` нашр кун (url: https://claude.ai/artifact/Jon7Gzzf6hqi4jyXH49zeJ, file_path=shell.html, files={...pub/*}).
set -e
ROOT="$(cd "$(dirname "$0")/../.." && pwd)"; OUT="${1:-/tmp/artifact_pub}"; mkdir -p "$OUT"
cd "$ROOT/tools" && node build.mjs >/dev/null && cd "$ROOT"
cp dist/index.html "$OUT/game.html"; cp dist/music.m4a "$OUT/music.mp4"; cp dist/logo-rounded.png "$OUT/logo.png"   # .m4a Artifact қабул намекунад → .mp4
base64 -w0 cosmos/models/ship.glb > "$OUT/ship.b64.txt"; base64 -w0 cosmos/models/astronaut.glb > "$OUT/astronaut.b64.txt"  # .glb қабул намешавад → base64
for f in color.jpg water.jpg dem.jpg clouds.png rivers.json stars.json gday.jpg gnight.jpg gcloud.png; do cp "cosmos/earth/$f" "$OUT/earth_$f"; done
cp tools/artifact/shell.html "$OUT/shell.html"
python3 - "$OUT" <<'PY'
import sys,os,re
o=sys.argv[1];sz=lambda n:os.path.getsize(os.path.join(o,n));p=os.path.join(o,'shell.html');s=open(p).read()
s=re.sub(r"GAME_BYTES=\d+","GAME_BYTES=%d"%sz('game.html'),s,1);s=re.sub(r"MUSIC_BYTES=\d+","MUSIC_BYTES=%d"%sz('music.mp4'),s,1);s=re.sub(r"LOGO_BYTES=\d+","LOGO_BYTES=%d"%sz('logo.png'),s,1)
s=re.sub(r"SHIP_BYTES=\d+","SHIP_BYTES=%d"%sz('ship.b64.txt'),s,1);s=re.sub(r"ASTRO_BYTES=\d+","ASTRO_BYTES=%d"%sz('astronaut.b64.txt'),s,1)
e=sum(sz('earth_'+f) for f in['color.jpg','water.jpg','dem.jpg','clouds.png','rivers.json','stars.json','gday.jpg','gnight.jpg','gcloud.png']);s=re.sub(r"EARTH_BYTES=\d+","EARTH_BYTES=%d"%e,s,1)
for f,k in[('gday.jpg','gday'),('gnight.jpg','gnight'),('gcloud.png','gcloud')]:
    s=re.sub(r"\['%s', 'earth_%s', \d+\]"%(k,f),"['%s', 'earth_%s', %d]"%(k,f,sz('earth_'+f)),s,1)
open(p,'w').write(s);print('OK',o,'earth',e)
PY
