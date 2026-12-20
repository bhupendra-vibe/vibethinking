#!/usr/bin/env bash
# Renders video/frames/*.html to PNG with headless Chrome, then joins them into an MP4 with crossfades.
set -e
cd "$(dirname "$0")"
CHROME="/c/Program Files/Google/Chrome/Application/chrome.exe"
while read -r name dur kind; do
  [ -f "frames/$name.png" ] && [ "frames/$name.png" -nt "frames/$name.html" ] && continue
  "$CHROME" --headless=new --disable-gpu --hide-scrollbars --force-device-scale-factor=1 --window-size=1920,1080 \
    --screenshot="$(cygpath -w "$PWD/frames/$name.png")" "file:///$(cygpath -m "$PWD/frames/$name.html")" 2>/dev/null
done < frames/list.txt
node -e '
const fs=require("fs");const L=fs.readFileSync("frames/list.txt","utf8").trim().split("\n").map(l=>l.split(" "));
const T=L.map((l,i)=>i===0?0:(l[2]==="new"?0.45:0.25));
let args=[],f=[],off=0,prev="0:v";
L.forEach((l,i)=>{const d=+l[1]+(T[i+1]||0);args.push("-loop","1","-framerate","30","-t",d.toFixed(2),"-i","frames/"+l[0]+".png");});
for(let i=1;i<L.length;i++){off+=(+L[i-1][1]);const out=i===L.length-1?"vout":"v"+i;f.push(`[${prev}][${i}:v]xfade=transition=fade:duration=${T[i]}:offset=${off.toFixed(2)}[${out}]`);prev=out;}
f.push("[vout]format=yuv420p,fade=t=out:st="+(off+(+L[L.length-1][1])-0.6).toFixed(2)+":d=0.6[final]");
fs.writeFileSync("frames/args.json",JSON.stringify({args,filter:f.join(";")}));'
node -e '
const {args,filter}=require("./frames/args.json");const {spawnSync}=require("child_process");
const r=spawnSync("ffmpeg",["-y","-loglevel","error",...args,"-filter_complex",filter,"-map","[final]","-r","30","-c:v","libx264","-preset","medium","-crf","18","-movflags","+faststart","ai-supremacy-across-countries.mp4"],{stdio:"inherit"});process.exit(r.status);'
ffprobe -v error -show_entries format=duration -of csv=p=0 ai-supremacy-across-countries.mp4
