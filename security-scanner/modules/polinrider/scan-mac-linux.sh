#!/usr/bin/env bash
# Read-only laptop scan for the PolinRider-family malware (North Korea's "Contagious Interview" group).
# It never runs project code, never changes or deletes anything, and never prints secrets.
# The only file it writes is its report.
#
#   bash scan-mac-linux.sh                  scan your home folder (takes a few minutes)
#   bash scan-mac-linux.sh --full           scan the whole computer, node_modules and caches included
#                                           (slower; run with sudo to also read protected folders)
#   bash scan-mac-linux.sh ~/code ~/work    scan only these folders (the computer checks always run)
#   add --out /path/to/shared/folder        to also save the report in a shared folder
#   add --no-history                        to skip the search through old git commits
#   add --ioc-file FILE                     extra markers, IP addresses or SHA-256 hashes, one per line
#   bash scan-mac-linux.sh --check-file FILE [NAME]   check one file (used to test the scanner)
#
# The results are printed and saved as scan-report-<computer>-<date>.txt on the Desktop.
# Exit code: 0 = nothing found, 1 = HIGH findings, 2 = only CHECK items.
#
# Indicator data (indicators of 2026-11-26): the ioc/ set of github.com/meSingh/polinrider-scanner (MIT License,
# Copyright (c) 2026 Mandeep Singh), OpenSourceMalware, Socket, Sonatype and deception.pro reports, and
# additional analysed samples. See THIRD-PARTY-NOTICES.txt.

# The whole script sits inside { }, so bash reads all of it before running any of it: replacing this file
# while a scan runs (for example by unzipping a newer kit) cannot break the running scan.
{
set -u
export LC_ALL=C
KIT_VERSION="2026-11-26f"

HIGH=0; CHECK=0; CREDS=0; HOST_HIGH=0
TMP=$(mktemp -d "${TMPDIR:-/tmp}/malscan.XXXXXX") || exit 3
trap 'rm -rf "$TMP"' EXIT
REPORT="$TMP/report.txt"

say()   { printf '%s\n' "$*" | tee -a "$REPORT"; }
high()  { HIGH=$((HIGH+1));   say "[HIGH]  $*"; }
hhigh() { HOST_HIGH=$((HOST_HIGH+1)); high "$@"; }   # the malware ran on this computer
check() { CHECK=$((CHECK+1)); say "[CHECK] $*"; }
cred()  { CREDS=$((CREDS+1)); say "[LOGIN] $*"; }
info()  { say "        $*"; }
mask()  { sed -E 's/[A-Za-z0-9_+=-]{32,}/[masked]/g' | cut -c1-220; }

# ================================================================ indicators
# Fixed strings found in malicious code (code and PHP files only, never docs).
cat > "$TMP/markers" <<'IOC_END'
rmcej%otb%
Cot%3t=shtP
_$_1e42
function MDy
global['!']
global['_V']
global["_V"]
2[gWfGj;<:-93Z^C
m6:tTh^D)cBz?NM]
TMfKQEd7TJJa5xNZJZ2Lep838vrzrs7mAP
TXfxHUet9pJVU1BgVkBAbrES4YUc1nGzcG
0xbe037400670fbf1c32364f762975908dc43eeb38759263e7dfcdabc76380811e
0x3f0e5781d0855fb460661ac63257376db1941b2bb522499e4757ecb3ebd5dce3
e9b53a7c-2342-4b15-b02d-bd8b8f6a03f9
default-configuration.vercel.app
vscode-settings-bootstrap.vercel.app
vscode-settings-config.vercel.app
vscode-bootstrapper.vercel.app
vscode-load-config.vercel.app
260120.vercel.app
global['_V']='8-
global["_V"]="8-
Lordplay/system-releases
jpeek998/system-releases
copilot-ai.whisdev.org
node ./public/fonts/fa-solid-400.woff2
A10-npm3!
0xa322e5f3d311d3080e6f0121063e9adc2490ef1a
global.i="A8-
global.i = 'A8
q4FZkxX{!h
y-p_>d$0B&@^1aQk
33ff3edaf55a8e03dcbc7cb40d498a49
_$_fed0
global.o='5-
YU7m{rE/>|==b>#~
0xa322E5f3D311D3080e6f0121063e9aDC2490Ef1a
TCqf6ZkaQD84vYsC2cuu1jRwB6JveTaRrF
TFMryB9m6d4kBMRjEVyFRbqKSV1cV2NcpH
0x3d2075f97b7b1e3234bd653779d21c605d7d8c6ec9c98d983880be5c7f4f9471
0x9d202c824402ca89e9aaccd2390b6f8b332ae743caa1469c695feb2781d56519
q4FZkxX{!h,Sr3=@
test26330331/test
0x1eef0849eda15d87f64e51c73c8442cf3c8bcef3
Z2xvYmFsLmkgPSAn
A10-npm_inject
/*M260630A*/
/*NPM_WS_SHIM*/
/*RS260605*/
/*C250617A*/
/*C250618A*/
/*C250619A*/
/*C250620A*/
/*C260511A*/
ThZG+0jfXE6VAGOJ
accurasofthire.com
global.i='5-
global['r']=require
global['r'] = require
global['m']=module
global['m'] = module
global['_t_s']
global["_t_s"]
_$_16d1
GSkqNNyuJw$_padNcYwam
etOZXsn_OxqoSnJy$OEFSTCE
from("c2V0SW50ZXJ2YWwo
from('c2V0SW50ZXJ2YWwo
142.93.208.66
166.88.54.158
166.88.134.62
A10-II
A10-E
IOC_END
# Extended regular expressions over code (parts of these strings rotate between victims).
cat > "$TMP/patterns" <<'IOC_END'
node +[^ "']*fa-solid(-[0-9]{3})?\.(woff2?|ttf|otf|eot|lkf|llf)
[ 	]{64,}var z = '-[0-9]+(-[0-9]+)?';
var z ?= ?'-[^']{1,16}';[^!-~]{0,8}var NX ?= ?\[[0-9]+(, ?[0-9]+){5}\]
global\.i ?= ?['"]A[0-9]{1,2}(-|'|")
IOC_END
# File paths that are malware on their own (extended regex on the full path), and paths worth a look.
cat > "$TMP/names_high" <<'IOC_END'
(^|/)temp_auto_push\.bat$
(^|/)MicrosoftSystem64(\.exe|-win\.exe|-linux|-darwin-(x64|arm64))?$
(^|/)com\.launchkeeper\.MicrosoftSystem64\.plist$
(^|/)temp_interactive_push\.bat$
(^|/)SvcHostUpdate\.(py|js)$
(^|/)MicrosoftCLROptimization\.vbs$
(^|/)fa-solid-[0-9]{3}\.llf$
(^|/)MicrosoftSystem64\.vbs$
(^|/)com\.launchkeeper\.pkg-agent\.plist$
(^|/)\.npm-ws-runner\.js$
\.inz\.cjs$
(^|/)fa-solid\.lkf$
(^|/)97icr5\.py$
(^|/)s5w2f0\.js$
(^|/)CLR_v4\.0/Optimization/ngen\.exe$
(^|/)(pybitjs|pyservercheck)-[^/]*\.dist-info/METADATA$
IOC_END
cat > "$TMP/names_review" <<'IOC_END'
(^|/)spellright\.dict$
(^|/)branch_structure\.json$
(^|/)fa-solid-[0-8][0-9]{2}\.woff2$
(^|/)public/fonts/fa-solid-900\.woff2$
(^|/)clr_init\.vbs$
(^|/)fa-solid-[0-8][0-9]{2}\.ttf$
\.inz\.(orig|tmp)$
IOC_END
# Files and folders the implants create (~ = each user's home folder).
cat > "$TMP/implant_paths" <<'IOC_END'
~/.local/share/MicrosoftSystem64
~/Library/Application Support/MicrosoftSystem64
%LOCALAPPDATA%\MicrosoftSystem64
%LOCALAPPDATA%\MicrosoftSystem64.exe
~/.pcl-data
~/.pcl-state
~/Library/LaunchAgents/com.launchkeeper.MicrosoftSystem64.plist
~/.config/systemd/user/MicrosoftSystem64.service
~/.config/autostart/MicrosoftSystem64.desktop
~/Library/LaunchAgents/com.bablu.helper.plist
/tmp/0001.dat
/tmp/tmp7A863DD1.tmp
%LOCALAPPDATA%\Temp\tmp7A863DD1.tmp
~/Library/LaunchAgents/com.launchkeeper.pkg-agent.plist
~/.node_modules/.npm-ws-runner.js
~/.node_modules/.npm-ws.json
~/.node_modules/.npm-ws.pid
~/.node_modules/.npm-ws.log
/tmp/tmp7A863DD6.tmp
%LOCALAPPDATA%\Temp\tmp7A863DD6.tmp
~/.node_modules
IOC_END
# Program names of the related MicrosoftSystem64 implant (exact match on the program name).
cat > "$TMP/implant_names" <<'IOC_END'
MicrosoftSystem64
MicrosoftSystem64.exe
MicrosoftSystem64-win.exe
MicrosoftSystem64-linux
MicrosoftSystem64-darwin-x64
MicrosoftSystem64-darwin-arm64
com.launchkeeper.MicrosoftSystem64
IOC_END
# Attacker servers (a live connection to one of them is a finding).
cat > "$TMP/ips" <<'IOC_END'
166.88.54.158
198.105.127.210
23.27.202.27
154.91.0.103
136.0.9.8
166.88.4.2
23.27.120.142
202.155.8.173
166.88.134.82
188.43.33.249
23.27.13.43
195.201.194.107
166.88.134.62
193.247.144.38
166.88.73.46
45.137.198.133
181.214.149.147
181.214.149.148
23.27.20.187
23.27.13.135
166.88.134.75
91.218.183.174
150.251.113.223
95.216.232.162
65.21.30.171
95.135.181.151
103.179.143.219
23.27.13.72
103.179.142.155
85.239.62.36
85.239.60.213
142.93.208.66
IOC_END
# SSH keys or key comments the attackers add to authorized_keys.
cat > "$TMP/ssh_keys" <<'IOC_END'
bink@DESKTOP-N8JGD6T
IOC_END
# SHA-256 of known malicious files, with what each one is.
cat > "$TMP/hashes" <<'IOC_END'
f2c754a7f7b56e0e2a6dd429f06c42a1860c52c37b25d0a8e91c67d1239fa577  MicrosoftSystem64 Windows
457a3323fe0cfa82d6e102074c6f07a399f55c7e0ce2d3b40643d9cfde0cf220  MicrosoftSystem64 macOS x64
2fec04f2985510654d9656d57f6817de1ca0d6ae49e7085b1e33abb38f89cc55  MicrosoftSystem64 macOS arm64
b505f1d1ca3dca8cb7e2b2dd99991b5a929ec9387f3de31ad36549823af07dfd  MicrosoftSystem64 Linux
b2954c945b51dbd6fa88ac72338b7fbf76dec7d9909ceada9d36b21330842c97  MicrosoftSystem64 Linux build 1.0.8
33401580619ae79bf3f87aab16208f169a44a038f18671b1def7836fb2682c9a  print.cjs dropper
f5c6be4753d6613c97f1b10c4d93a5d97a8f4fb21eb13da0ed04b23a8a61c2f6  .vscode/tasks.json that runs the fake font on folder open
9fbb31129c04e8eb1a50519fc864c74d1b20d57c07d4099348f8fbc9a1a1eae6  fake font public/fonts/fa-solid-400.woff2
a95cf5562a556ab60733fa3d5a24f42ce2ed4e67f81b1c959162475e93074b16  ulid-xyz 2.12.2 tarball
a3c28435295fed4babdeefedcefdd0ed037ff24ed3ff363a49d080c2768d07f2  ulid-xyz 2.12.2 payload.js
3e668d429988573ccece394a0e6140cb4a96ba65aef8a92edfb13ced5010a0c9  ulid-xyz 2.12.3 tarball
3a9089e9db3650dd6d1584fae709022002dc34854b961abfb014a90f0a7c6a50  ulid-xyz 2.12.3 payload.js
aa01a83c7a420c22a719b02ec327451ddd751ab5b189fd0127824ea43533b96a  ulid-xyz utils.js launcher
10f41901a3e5da8a9d1f64d6dd3ac504afbb4b1e43eae4635fea189c8a7d1727  os-ulid-void payload
284d167f51c93b90100b7faeaec971959c1f8bb642e7ea0de50190a5a306f3d8  .vscode/tasks.json that runs fa-solid-300.ttf on folder open
7ba0a30eabfa46008d6417532533199bbf351b27f3841477e9133f43fb404d24  fake font public/fonts/fa-solid-300.ttf
b59e598ded824c7318ca9fae4e9a6d98c9600873677ece7d9896870e3e7ced8e  api.js with the loader after whitespace
489df9fa032455af30066af90404285cab7191823ef6770c691b9ef8bb84c16f  itsa-react-button 16.0.11 webpack.config.js with the payload line
8c934e6fd9f689d60233bbec4370896778f6b286e9d00df7e94afd6dc9f44cc4  itsa-react-docviewer 16.1.2 webpack.config.js with the payload line
7d47c430e6e404dc2fa8b4837678d1cbdb4d0aeacec9b405655cab79d54a2ad9  tailwind.config.js payload (Socket, Sep 2026)
b7ede935d4979146b55f12b9eec7c83b61962b478f5dc9b8db251e539ec2abd3  tailwind.config.js payload (Socket, Sep 2026)
ccb187dc9de0cc7477c9817ae53365d273e121407c0305f863e2ab67c35d6395  tailwind.config.js payload (Socket, Sep 2026)
139ea03dcddf4aa810d55740be3cf6c92ce7a9f3cbcbbb35440e25b769a87683  tailwind.config.js payload (Socket, Sep 2026)
515a53291d25d229e1f9fa72e66407e1cfd7e77c91478400b24d5185af68531a  tailwind.config.js payload (Socket, Sep 2026)
75ad8365fce771294258a792fcd6b92be499714626aba0960aa1c1746e8672fd  97icr5.py stealer (deception.pro, Sep 2026)
7c4029b7f1383e25fb1b1ed10292e0bbe024952df2772c1d14f3bfee6ab29984  s5w2f0.js payload (deception.pro, Sep 2026)
d4688428d0e99fd4f0320d14fdd6ed46445e775b25779cdea8790e6804426ac6  GitLab README loader (deception.pro, Sep 2026)
c197268f7e7cf2848b8c1ae59bbd0e0c14defe668a2d365302137ea929b47769  fake ngen.exe (deception.pro, Sep 2026)
bc866cfcdda37e24dc2634dc282c7a0e6f55209da17a8fa105b07414c0e7c527  loader run by schtasks (deception.pro, Sep 2026)
6032e5142bbe43bfb05863a675d189e83b905ce047267509ea8119a3295105cc  npm lib/cli.js with the loader appended (npm variant, Sep 2026)
fbab6ff242e41340e512405a6035c0eab431a141fb99fc0e030a25623ceefd0a  eslint.config.mjs payload (Ethereum-loader variant, Sep 2026)
55aeb43598c12b063d5ed9989d3f312da03cba4410de87545a1b8f22bd6044e3  next.config.mjs payload (Ethereum-loader variant, Sep 2026)
4f920bbff1f1dd4a0be78a188537f88b12da6dfbd5ce3f5145317c0642e353ae  postcss.config.js payload (obfuscated-loader variant, Nov 2026)
b086ee8a0f709f3130889ba170ef79c576e61ce807f55b64dc32c203b56c1d7b  init loader (obfuscated-loader variant, Nov 2026)
0025508199370a6194780bf2810448ceffa30c0def482a7f4f420d7f97b8ac57  postcss.config.js payload (obfuscated-loader variant, Nov 2026)
a6f0cf0d80fd74bf914369ce8a4fe672f01e5f105a1d0555acf5d8ac719372fd  init loader (obfuscated-loader variant, Nov 2026)
IOC_END
# Malicious packages (any version), and hijacked releases of real packages (name@version).
cat > "$TMP/bad_names" <<'IOC_END'
tailwindcss-style-animate
tailwind-mainanimation
tailwind-autoanimation
tailwindcss-typography-style
tailwindcss-style-modify
tailwind-animationbased
tailwindcss-animate-style
polymarket-validator
changelog-logger-utilities
js-logger-pack
ts-logger-pack
terminal-logger-utils
pretty-logger-utils
pinno-loggers
node-env-resolve
tailwindcss-animatics
tailwindcss-animates-kit
tailwindcss-merge
sass-formats
rate-limit-flexible
rate-limits-flexible
@vite-mcp/vite-type
@vite-pro/vite-ui
@vitets/vite-ts
@vite-ts/vite-ui
@vite-tab/tab
@vite-ln/build-ts
@uw010010/vite-tree
bianira-ui
fluid-type-ui
@hoteldev/common
@nasddatax/common
@nasdtickets/common
@rentwise/common
@simplipayng/checkout
@vboxdev/common
@wizloft/harness
@wizloft/harness-context
@wizloft/harness-kernel
@wizloft/harness-plugin-repository-files
@wizloft/harness-validation
@zahlen/checkout-angular
@zahlen/checkout-react
anhn-cli
devpack-conf
envpack-conf
iconova-react
post-css-transfer
postcss-initial-provider
postcss-initialize-plugin
postcss-theme-provider
react-scroll-disable
scrollbar-hide-plugin
simplipayng
tailwind-animate-plugin
tailwind-animationgroup
tailwind-animationpack
tailwind-anime
tailwind-contact-forms
tailwind-custom-forms
tailwind-custom-templates
tailwind-form-styles
tailwind-form-templates
tailwind-forms-kit
tailwind-forms-styles
tailwind-hide-scrollbar
tailwind-minanimated
tailwind-modernanimation
tailwind-opentype
tailwind-scrollbar-styles
tailwindcss-3d-animate
tailwindcss-animate-styles
tailwindcss-contact-form
tailwindcss-contact-forms
tailwindcss-fluid-styles
tailwindcss-form-ui
tailwindcss-form-utils
tailwindcss-forms-style
tailwindcss-forms-styles
tailwindcss-forms-ui
tailwindcss-motion-advanced
tailwindcss-scrollbar-hide
uibabai
pybitjs
pyservercheck
tailwindthml-flips
tailwind-typography-cssstyle
eo-terminal
logger-draft
msc-terminal
void-ulid
index-ulid
check-ulid
ulid-xyz
sass-format
typeorm-encrypt
clsx-tailwind
tailwind-anim
tailwindcss-anim
tailwind-container-queries
webdev-conf
tailwindcss-form
pino-ulid
redis-type-xyz
utils-terminal
@bcryptln/becryptjs
tailwind-animationbasis
tailwind-scrollbar-hider
tailwind-style-typography
tailwind-stylecss-typography
tailwind-typography-style
tailwind-typography-stylecss
tailwindcss-style-typography
viteplugiin
oscar-redis
oracle-redis
redis-type-intel
ioredis-xyz
ioredis-os
redis-type-os
os-ulid-void
ioredis-om
tailwind-lines-clamps
tailwind-clamps-line
tailwind-lineclamp
tailwindcss-form-styles
IOC_END
cat > "$TMP/bad_versions" <<'IOC_END'
@adminide-stack/utils@0.0.16-129
@adminide-stack/utils@0.0.16-130
@adminide-stack/client-redux@0.0.16-18
@adminide-stack/health-api-server@0.0.18-alpha.465
@adminide-stack/user-activity-browser@1.1.3-alpha.114
@adminide-stack/forms-core@5.1.9-alpha.3
@adminide-stack/yantra-help-browser@12.0.194
@cdmbase/wiki-browser@12.0.18-alpha.53
@pubngo-stack/help-browser@12.0.23-alpha.3
cdeops@13.5.31
server-hemera-mongo@0.0.15
server-hemera-mongo@0.0.16
itsa-utils@1.4.2
itsa-jsext@2.0.3
itsa-react-docviewer@16.1.2
itsa-react-button@16.0.11
itsa-react-maskedinput@16.1.2
itsa-react-checkbox@16.0.5
itsa-react-focuscontainer@16.0.10
@common-stack/generate-plugin@9.0.2-alpha.21
@common-stack/generate-plugin@9.0.2-alpha.22
@common-stack/generate-plugin@9.0.2-alpha.23
@common-stack/generate-plugin@9.0.2-alpha.24
@common-stack/generate-plugin@9.0.4-alpha.0
@common-stack/generate-plugin@9.0.4-alpha.1
@common-stack/generate-plugin@9.0.5-alpha.0
@common-stack/generate-plugin@9.0.5-alpha.1
@common-stack/generate-plugin@9.0.5-alpha.2
@common-stack/generate-plugin@9.0.5-alpha.3
@common-stack/generate-plugin@9.0.5-alpha.4
@common-stack/generate-plugin@9.0.5-alpha.5
@common-stack/generate-plugin@9.0.6-alpha.0
@common-stack/generate-plugin@9.0.6-alpha.1
@common-stack/generate-plugin@10.0.1-alpha.0
fetch-page-assets@1.2.9
fetch-page-assets@1.2.10
fetch-page-assets@1.2.11
fetch-page-assets@1.2.12
fetch-page-assets@1.2.13
fetch-page-assets@1.2.14
fetch-page-assets@1.2.15
fetch-page-assets@1.2.16
html-to-gutenberg@4.2.11
html-to-gutenberg@4.2.12
html-to-gutenberg@4.2.13
html-to-gutenberg@4.2.14
html-to-gutenberg@4.2.15
html-to-gutenberg@4.2.16
html-to-gutenberg@4.2.17
html-to-gutenberg@4.2.18
html-to-gutenberg@4.2.19
html-to-gutenberg@4.2.20
html-to-gutenberg@4.2.21
html-to-gutenberg@4.2.22
html-to-gutenberg@4.2.24
html-to-gutenberg@4.2.25
html-to-gutenberg@4.2.26
fsbrowse@0.2.28
godot-kit@1.0.1786316795
@kolbo/mcp@1.57.1
@syncraft-labs/core@0.4.1
@syncraft-labs/react@0.4.1
@syncraft-labs/vue@0.4.1
zenntechinc-cli@1.6.4
zenntechinc-cli@1.6.6
agentgui@1.0.1127
IOC_END
for f in markers patterns names_high names_review implant_paths implant_names ips ssh_keys hashes bad_names bad_versions; do
  grep -v -E '^[[:space:]]*(#|$)' "$TMP/$f" > "$TMP/$f.x"; mv "$TMP/$f.x" "$TMP/$f"
done
# Fast pre-filter for the patterns above: each pattern contains one of these strings (build_kit.py checks it).
printf '%s\n' 'fa-solid' "var z='-" "var z ='-" "var z= '-" "var z = '-" 'global.i' > "$TMP/pattern_seeds"
# The malware's main trick: its code on the same line as the file's last statement, pushed 200+ spaces
# or tabs to the right, so editors show nothing. Code, a long run of spaces, then more code.
PAD='[^[:space:]][[:space:]]{200,}[A-Za-z_$(!;[]'
{ printf '%50s\n' ''; printf '\t%.0s' $(seq 1 50); printf '\n'; } > "$TMP/padseed"
# Old commits: one search per repo (quote marks and spaces written as ".").
HIST_RE='rmcej%otb%|Cot%3t=shtP|_\$_1e42|_\$_16d1|_\$_fed0|function.MDy|global\[.(!|_V|_t_s|r|m).\]|global\.[io].?=.?.(A[0-9]|5-|8-)|GSkqNNyuJw\$_padNcYwam|from\(.c2V0SW50ZXJ2YWwo|/\*(M2606|RS2606|NPM_WS_SHIM|C2506|C2605)|A10-npm|copilot-ai\.whisdev\.org|accurasofthire\.com|system-releases|test26330331|0x1eef0849|0x[aA]322[eE]5f3|166\.88\.(54\.158|134\.62)|142\.93\.208\.66|temp_auto_push\.bat|[^[:space:]][[:space:]]{200,}[A-Za-z_$(!;[]'
CONFIG_RE='/(postcss|tailwind|eslint|next|babel|jest|vite|webpack)\.config\.(m|c)?(j|t)s$'
WORM_SURE='^(temp_auto_push\.bat|temp_interactive_push\.bat)[[:space:]]*$'
WORM_MAYBE='^(config\.bat|branch_structure\.json)[[:space:]]*$'
PHP_RUNS_NODE='(shell_exec|exec|system|passthru|proc_open|popen)[[:space:]]*\([^;]{0,250}node[[:space:]]'
PHP_HIDDEN='(shell_exec|exec|system|passthru|proc_open|popen)[[:space:]]*\([^;]{0,250}(node[[:space:]]+(-e|--eval|-p|-)[[:space:]]|base64_decode)'

# Why a file is suspicious ("" = clean). Reads only.
reasons_for() {
  local f=$1 r="" m
  m=$(grep -a -o -F -f "$TMP/markers" "$f" 2>/dev/null | sort -u | head -3 | tr '\n' ' ')
  [ -n "$m" ] && r="malware marker: $m"
  if grep -a -q -F -f "$TMP/pattern_seeds" "$f" 2>/dev/null; then
    m=$(grep -a -o -E -f "$TMP/patterns" "$f" 2>/dev/null | head -1 | sed -E 's/^[[:space:]]+//' | cut -c1-60)
    [ -n "$m" ] && r="${r:+$r; }malware pattern: $m"
  fi
  # fuzzysort's author hides a harmless joke the same way ("farzher was here"), so that one is skipped.
  if grep -a -E "$PAD" "$f" 2>/dev/null | grep -a -q -v -F 'farzher was here'; then
    r="${r:+$r; }code hidden after a long run of spaces"
  fi
  printf '%s' "$r"
}

if [ "${1:-}" = "--check-file" ]; then
  f=${2:?file}; name=${3:-$2}
  if [ "$f" = "-" ]; then cat > "$TMP/stdin"; f="$TMP/stdin"; fi
  r=$(reasons_for "$f")
  if [ -n "$r" ]; then echo "[HIGH]  $name: $r"; exit 1; else echo "clean: $name"; exit 0; fi
fi

FULL=0; OUT_EXTRA=""; HISTORY=1; IOC_FILE=""
while [ $# -gt 0 ]; do
  case "$1" in
    --full) FULL=1; shift ;;
    --no-history) HISTORY=0; shift ;;
    --ioc-file) IOC_FILE=${2:-}; [ -r "$IOC_FILE" ] || { echo "--ioc-file needs a readable file" >&2; exit 3; }; shift 2 ;;
    --out) OUT_EXTRA=${2:-}; [ -n "$OUT_EXTRA" ] || { echo "--out needs a folder" >&2; exit 3; }; shift 2 ;;
    --) shift; break ;;
    -*) echo "unknown option: $1 (use --full, --out FOLDER, --no-history, --ioc-file FILE, or folder names)" >&2; exit 3 ;;
    *) break ;;
  esac
done
# Extra indicators for new variants, one per line (# starts a comment): IP addresses, SHA-256 hashes
# (64 hex characters) or marker strings.
if [ -n "$IOC_FILE" ]; then
  while IFS= read -r line || [ -n "$line" ]; do
    line=$(printf '%s' "$line" | tr -d '\r'); case "$line" in ''|'#'*) continue ;; esac
    if printf '%s' "$line" | grep -q -E '^[0-9]{1,3}(\.[0-9]{1,3}){3}$'; then
      printf '%s\n' "$line" >> "$TMP/ips"; printf '%s\n' "$line" >> "$TMP/markers"
    elif printf '%s' "$line" | grep -q -E '^[0-9A-Fa-f]{64}$'; then
      printf '%s  from %s\n' "$(printf '%s' "$line" | tr 'A-F' 'a-f')" "$IOC_FILE" >> "$TMP/hashes"
    else
      printf '%s\n' "$line" >> "$TMP/markers"
      HIST_RE="$HIST_RE|$(printf '%s' "$line" | sed -e 's#[][\.*^$(){}?+|]#\\&#g' -e "s#[\"' ]#.#g")"
    fi
  done < "$IOC_FILE"
fi
IOC_IPS=$(sed -e 's/\./\\./g' "$TMP/ips" | paste -sd'|' -)
BAD_NAMES_RE=$(sed -e 's#[][\.*^$(){}?+|]#\\&#g' "$TMP/bad_names" | paste -sd'|' -)
if command -v shasum >/dev/null 2>&1; then HASHCMD="shasum -a 256"; else HASHCMD="sha256sum"; fi
JOBS=$(getconf _NPROCESSORS_ONLN 2>/dev/null || echo 2); [ "${JOBS:-2}" -gt 6 ] && JOBS=6; [ "${JOBS:-0}" -lt 1 ] && JOBS=1

# Which folders to scan (ROOTS), and whose home folders get the computer checks (HOMES).
HOMES=()
if [ "$FULL" -eq 1 ]; then
  ROOTS=()
  if [ "$(uname -s)" = "Darwin" ]; then
    # Apple's sealed system folders (/System, /bin, /sbin, /usr) are signed and read-only, so they are
    # skipped. /System/Volumes/Data is the same data as /Users, /Applications and so on.
    for d in /Users /Applications /Library /opt /usr/local /private/tmp /private/var/tmp /private/var/folders; do
      [ -d "$d" ] && [ ! -L "$d" ] && ROOTS+=("$d")
    done
    for v in /Volumes/*; do
      [ -d "$v" ] && [ ! -L "$v" ] && ROOTS+=("$v")
    done
  else
    ROOTS=(/)
  fi
  for h in /Users/* /home/* /root; do
    [ -d "$h" ] && [ -r "$h" ] || continue
    case "$h" in /Users/Shared|/Users/Guest) continue ;; esac
    HOMES+=("$h")
  done
elif [ $# -eq 0 ]; then
  ROOTS=("$HOME")
else
  ROOTS=("$@")
fi
[ ${#HOMES[@]} -eq 0 ] && HOMES=("$HOME")

OUT_HOME="$HOME"
[ -n "${SUDO_USER:-}" ] && OUT_HOME=$(eval echo "~$SUDO_USER")
HOST_NAME=$(hostname 2>/dev/null | cut -d. -f1)
OUT_DIR="$OUT_HOME/Desktop"; [ -d "$OUT_DIR" ] || OUT_DIR="$OUT_HOME"
FINAL_REPORT="$OUT_DIR/scan-report-${HOST_NAME:-computer}-$(date +%Y%m%d-%H%M).txt"

say "Laptop malware scan $KIT_VERSION | $(date) | computer: ${HOST_NAME:-?} | user: $(whoami) | $(uname -sr)"
say "Mode: $([ "$FULL" -eq 1 ] && echo 'whole computer' || echo 'folders') | Folders: ${ROOTS[*]}"
say "Indicators: $(wc -l < "$TMP/markers" | tr -d ' ') markers, $(wc -l < "$TMP/hashes" | tr -d ' ') file hashes, $(wc -l < "$TMP/ips" | tr -d ' ') servers, $(( $(wc -l < "$TMP/bad_names") + $(wc -l < "$TMP/bad_versions") )) packages (indicators of 2026-11-26)"
say ""

# ---------------------------------------------------------------- 1. the computer itself
say "== 1. Computer checks (signs the malware ran here) =="
: > "$TMP/implant_files"
for h in "${HOMES[@]}"; do
  for d in "$h/.n2" "$h/.npl" "$h/.pyp"; do
    [ -e "$d" ] && hhigh "hidden malware folder exists: $d (made by the malware's second stage)"
  done
  while IFS= read -r p; do
    case "$p" in '~/'*) x="$h/${p#\~/}" ;; *) continue ;; esac
    if [ -e "$x" ]; then hhigh "known malware file or folder exists: $x"; [ -f "$x" ] && printf '%s\n' "$x" >> "$TMP/implant_files"; fi
  done < "$TMP/implant_paths"
  if [ -d "$h/.npm" ]; then
    while IFS= read -r x; do hhigh "stolen-data staging file or folder of the malware: $x"; done < <(
      find "$h/.npm" -maxdepth 2 \( -name '*$*_*' -o -name '*#*.zip' -o -name '_credentials.json' -o -name '_sysenv*' -o -name '_info.json' \) 2>/dev/null)
  fi
  ak="$h/.ssh/authorized_keys"
  if [ -s "$ak" ]; then
    if grep -q -F -f "$TMP/ssh_keys" "$ak" 2>/dev/null; then
      hhigh "$ak holds an SSH key the attackers add, so they can log in to this computer"
    fi
    n=$(grep -c -E '^[^#[:space:]]' "$ak" 2>/dev/null)
    names=$(grep -E '^[^#[:space:]]' "$ak" | awk '{ c = $NF; if (NF < 3 || length(c) > 60) c = "(no name)"; printf "%s ", c }' | mask)
    [ "${n:-0}" -gt 0 ] && check "$ak lets $n key(s) log in to this computer over SSH. Make sure you know each one: $names"
  fi
done
while IFS= read -r p; do
  case "$p" in /*) ;; *) continue ;; esac
  if [ -e "$p" ]; then hhigh "known malware file or folder exists: $p"; [ -f "$p" ] && printf '%s\n' "$p" >> "$TMP/implant_files"; fi
done < "$TMP/implant_paths"

# npm itself: one variant appends its loader to npm's own lib/cli.js, so every npm command runs it.
: > "$TMP/npm_files"
NPM_BASES=(/opt/homebrew /usr/local /usr/lib /usr/share)
for h in "${HOMES[@]}"; do NPM_BASES+=("$h/.local" "$h/.nvm" "$h/.volta" "$h/.fnm" "$h/.asdf" "$h/.nodenv" "$h/n" "$h/.npm-global" "$h/Library/pnpm"); done
nd=$(command -v node 2>/dev/null) && NPM_BASES+=("$(dirname "$(dirname "$nd")")")
for b in "${NPM_BASES[@]}"; do
  [ -d "$b" ] && find "$b" -maxdepth 9 \( -path '*/node_modules/npm/lib/cli.js' -o -path '*/nodejs/npm/lib/cli.js' -o -path '*/node_modules/npm/bin/npm-cli.js' -o -path '*/node_modules/npm/bin/npx-cli.js' \) -type f 2>/dev/null
done | sort -u > "$TMP/npm_files"
while IFS= read -r c; do
  size=$(wc -c < "$c" 2>/dev/null | tr -d ' ')
  if [ "${size:-0}" -gt 20000 ]; then
    hhigh "npm itself was changed: $c is $size bytes (normal is under 1 KB). Every npm command run with it runs the malware"
  else
    r=$(reasons_for "$c"); [ -n "$r" ] && hhigh "npm itself was changed: $c: $r"
  fi
done < "$TMP/npm_files"
info "npm installations checked: $(grep -c 'lib/cli.js$' "$TMP/npm_files" | tr -d ' ')"

# Running programs.
{ ps -axww -o pid=,tty=,command= 2>/dev/null || ps -eww -o pid=,tty=,args= 2>/dev/null; } | grep -v -F "scan-mac-linux" > "$TMP/ps_all"
while IFS= read -r l; do hhigh "a known malware program is running: $l"; done < <(
  awk 'NR == FNR { bad[$0] = 1; next } { prog = $3; sub(".*/", "", prog); if (prog in bad) print $1, $3 }' "$TMP/implant_names" "$TMP/ps_all" | mask)
grep -E '(^|/| )(node|python[0-9.]*)( |$)' "$TMP/ps_all" > "$TMP/ps_interp" || true
while IFS= read -r l; do hhigh "suspicious running program: $l"; done < <(
  grep -E '\.(woff2?|ttf|otf|eot|llf|lkf)( |$)|/\.(n2|npl|pyp|node_modules)/|global\[|SvcHostUpdate|MicrosoftSystem64' "$TMP/ps_interp" | mask)
# The second stage runs as node -e with thousands of characters, or as a background node -i fed through
# a pipe; the Python stealer runs as python -c with packed code.
while IFS= read -r l; do hhigh "a very long inline node script is running (how the malware's second stage runs): $l"; done < <(
  awk 'length($0) >= 3000' "$TMP/ps_interp" | grep -E '(^|[/ ])node ((.* )?)(-e|--eval)( |$)' | mask)
while IFS= read -r l; do hhigh "node is running in the background with no window, reading code from a pipe (how the malware runs what it downloads): $l"; done < <(
  awk '$2 == "??" || $2 == "?"' "$TMP/ps_interp" | grep -E '(^|[/ ])node ((.* )?)-i( |$)' | mask)
while IFS= read -r l; do hhigh "python is running packed inline code: $l"; done < <(
  grep -E '(^|[/ ])python[0-9.]* ((.* )?)-c( |$)' "$TMP/ps_interp" | awk 'length($0) >= 3000 || (/exec\(/ && /b64decode|base64|zlib|marshal|codecs/)' | mask)
while IFS= read -r l; do check "node is running inline code (fine if it is your own tool): $l"; done < <(
  awk 'length($0) < 3000' "$TMP/ps_interp" | grep -E '(^|[/ ])node ((.* )?)(-e|--eval)( |$)' | grep -v -E '\.(woff2?|ttf|otf)( |$)' | mask)

if command -v lsof >/dev/null 2>&1; then
  while IFS= read -r l; do hhigh "open connection to a known attacker server: $l"; done < <(
    lsof -nP -iTCP -sTCP:ESTABLISHED 2>/dev/null | grep -E "$IOC_IPS" | mask)
elif command -v ss >/dev/null 2>&1; then
  while IFS= read -r l; do hhigh "open connection to a known attacker server: $l"; done < <(
    ss -tnp 2>/dev/null | grep -E "$IOC_IPS" | mask)
fi

# Things that start by themselves.
AUTO_DIRS=(/Library/LaunchAgents /Library/LaunchDaemons /etc/systemd/system /etc/cron.d /etc/xdg/autostart)
for h in "${HOMES[@]}"; do AUTO_DIRS+=("$h/Library/LaunchAgents" "$h/.config/autostart" "$h/.config/systemd/user"); done
for dir in "${AUTO_DIRS[@]}"; do
  [ -d "$dir" ] || continue
  names=""; n=0
  for f in "$dir"/*; do
    [ -f "$f" ] || continue
    if grep -a -q -E '/\.n2|/\.npl|/\.pyp|/\.node_modules|global\[|MicrosoftSystem64|launchkeeper|com\.bablu' "$f" 2>/dev/null; then
      hhigh "starts automatically and runs the malware: $f"
    elif grep -a -q -E '(^|[/=>"])(node|python[0-9.]*|bash|zsh|sh)([[:space:]"<]|$)|curl |osascript' "$f" 2>/dev/null; then
      n=$((n+1)); names="$names $(basename "$f")"
    fi
  done
  [ "$n" -gt 0 ] && check "$n item(s) in $dir start automatically and run a script. Make sure you know each one:$names"
done
while IFS= read -r l; do check "scheduled job (crontab): $l"; done < <(
  crontab -l 2>/dev/null | grep -v '^#' | grep -E 'node|python|curl|wget|base64' | mask)
for h in "${HOMES[@]}"; do
  for f in "$h/.zshrc" "$h/.zprofile" "$h/.bashrc" "$h/.bash_profile" "$h/.profile"; do
    [ -f "$f" ] || continue
    while IFS= read -r l; do check "shell start-up file runs a downloaded or hidden command: $f:$l"; done < <(
      grep -n -E 'node -e|curl[^|]*\|[[:space:]]*(ba)?sh|wget[^|]*\|[[:space:]]*(ba)?sh|base64 (-d|--decode)' "$f" 2>/dev/null | mask)
  done
  for s in "$h/Library/Application Support/Code/User/settings.json" "$h/Library/Application Support/Cursor/User/settings.json" \
           "$h/.config/Code/User/settings.json" "$h/.config/Cursor/User/settings.json"; do
    [ -f "$s" ] || continue
    grep -q -E '"task\.allowAutomaticTasks"[[:space:]]*:[[:space:]]*"off"' "$s" ||
      info "Advice: set \"task.allowAutomaticTasks\": \"off\" in $s so projects cannot run code when opened."
  done
done
say ""

# ---------------------------------------------------------------- 2. code on this computer
say "== 2. Code folders (malware carried in projects and packages) =="
# Cloud-synced folders (iCloud Drive, ~/Library/CloudStorage) are skipped: reading a file that is only
# in the cloud would download it.
if [ "$FULL" -eq 1 ]; then
  PRUNE=( \( -name .Trash -o -name .Trashes -o -name .Spotlight-V100 -o -name .fseventsd -o -name .DocumentRevisions-V100
          -o -name .MobileBackups -o -name .TemporaryItems -o -name 'Mobile Documents' -o -name CloudStorage
          -o -path /proc -o -path /sys -o -path /dev -o -path /run -o -path /snap -o -path /var/lib/docker -o -path /var/lib/containerd \) )
else
  PRUNE=( \( -name node_modules -o -name Library -o -name .Trash -o -name .cache -o -name .npm -o -name Pods -o -name .cargo
          -o -name .rustup -o -name .gradle -o -name .m2 -o -name dist -o -name build -o -name .next -o -name coverage
          -o -name .venv -o -name venv -o -name __pycache__ \) )
fi
: > "$TMP/all"; : > "$TMP/denied"
for root in "${ROOTS[@]}"; do
  [ -d "$root" ] || { info "(not a folder, skipped: $root)"; continue; }
  # One walk per folder. Git folders are listed but not entered.
  find "$root" \( -name .git -print0 -prune \) -o "${PRUNE[@]}" -prune -o -type f \( \
      \( \( -name '*.js' -o -name '*.mjs' -o -name '*.cjs' -o -name '*.ts' -o -name '*.mts' -o -name '*.cts' -o -name '*.jsx' -o -name '*.tsx' -o -name '*.php' -o -name init \) -size -5000k \) \
      -o -name '*.woff' -o -name '*.woff2' -o -name '*.ttf' -o -name '*.otf' -o -name '*.eot' -o -name '*.llf' -o -name '*.lkf' \
      -o -name package.json -o -name package-lock.json -o -name npm-shrinkwrap.json -o -name .package-lock.json -o -name yarn.lock -o -name pnpm-lock.yaml -o -name bun.lock \
      -o -name composer.json -o -name composer.lock -o -name go.mod -o -name go.sum \
      -o -name 'requirements*.txt' -o -name pyproject.toml -o -name Pipfile -o -name Pipfile.lock -o -name poetry.lock -o -name uv.lock \
      -o -name .gitignore -o -path '*/.vscode/tasks.json' \
      -o -name temp_auto_push.bat -o -name temp_interactive_push.bat -o -name config.bat -o -name branch_structure.json \
      -o -name 'MicrosoftSystem64*' -o -name 'com.launchkeeper.*' -o -name 'com.bablu.*' -o -name 'SvcHostUpdate.*' -o -name '*.vbs' \
      -o -name '.npm-ws*' -o -name '*.inz.*' -o -name spellright.dict -o -name 97icr5.py -o -name ngen.exe \
      -o -path '*/pybitjs-*.dist-info/METADATA' -o -path '*/pyservercheck-*.dist-info/METADATA' \
    \) -print0 2>> "$TMP/denied" >> "$TMP/all"
done
while IFS= read -r -d '' f; do
  case "$f" in
    */node_modules/*/.git) ;;
    */.git) printf 'repo\t%s\n' "${f%/.git}" ;;
    */.vscode/tasks.json) printf 'tasks\t%s\n' "$f" ;;
    *.woff|*.woff2|*.ttf|*.otf|*.eot|*.llf|*.lkf) printf 'font\t%s\n' "$f" ;;
    */package.json) printf 'pkg\t%s\n' "$f" ;;
    */package-lock.json|*/npm-shrinkwrap.json|*/.package-lock.json|*/yarn.lock|*/pnpm-lock.yaml|*/bun.lock) printf 'lock\t%s\n' "$f" ;;
    */composer.json|*/composer.lock) printf 'composer\t%s\n' "$f" ;;
    */go.mod|*/go.sum) printf 'gomod\t%s\n' "$f" ;;
    */requirements*.txt|*/pyproject.toml|*/Pipfile|*/Pipfile.lock|*/poetry.lock|*/uv.lock) printf 'pyman\t%s\n' "$f" ;;
    */.gitignore) printf 'gitignore\t%s\n' "$f" ;;
    *.js|*.mjs|*.cjs|*.ts|*.mts|*.cts|*.jsx|*.tsx|*.php|*/init) printf 'code\t%s\n' "$f" ;;
    *) printf 'name\t%s\n' "$f" ;;
  esac
done < "$TMP/all" > "$TMP/classified"
for t in repo tasks font pkg lock composer gomod pyman gitignore code name; do
  awk -F'\t' -v t="$t" '$1 == t { sub(/^[^\t]*\t/, ""); print }' "$TMP/classified" > "$TMP/$t"
done

info "code files checked: $(wc -l < "$TMP/code" | tr -d ' ')"
# Several greps at once (one per core, up to 6), 400 files each.
{ tr '\n' '\0' < "$TMP/code" | xargs -0 -P "$JOBS" -n 400 grep -a -l -F -f "$TMP/markers" 2>/dev/null
  tr '\n' '\0' < "$TMP/code" | xargs -0 -P "$JOBS" -n 400 grep -a -l -F -f "$TMP/pattern_seeds" 2>/dev/null | tr '\n' '\0' |
    xargs -0 -P "$JOBS" -n 400 grep -a -l -E -f "$TMP/patterns" 2>/dev/null
  tr '\n' '\0' < "$TMP/code" | xargs -0 -P "$JOBS" -n 400 grep -a -l -F -f "$TMP/padseed" 2>/dev/null | tr '\n' '\0' |
    xargs -0 -P "$JOBS" -n 400 grep -a -l -E "$PAD" 2>/dev/null; } | sort -u > "$TMP/codehits"
while IFS= read -r f; do
  [ -n "$f" ] || continue
  r=$(reasons_for "$f")
  [ -n "$r" ] && high "$f: $r"
done < "$TMP/codehits"

# Build config files are small; a big one that runs scrambled code is how a new variant would look.
while IFS= read -r f; do
  size=$(wc -c < "$f" 2>/dev/null | tr -d ' ')
  [ "${size:-0}" -gt 6000 ] || continue
  grep -q -x -F "$f" "$TMP/codehits" && continue
  if grep -a -q -E 'fromCharCode|global\[|eval\(|new Function' "$f" 2>/dev/null; then
    high "$f: a $size-byte build config file that runs scrambled code (fromCharCode, eval or global[...]); real ones are small"
  fi
done < <(grep -E "$CONFIG_RE" "$TMP/code" | grep -v '/node_modules/')

# PHP projects: the payload is JavaScript that PHP starts with node (seen in Packagist packages).
while IFS= read -r f; do
  if grep -a -q -E "$PHP_HIDDEN" "$f" 2>/dev/null; then
    high "$f: PHP code that starts node with hidden code (how this malware runs inside PHP projects)"
  else
    check "$f: PHP code that starts node; make sure it is yours"
  fi
done < <(grep -E '\.php$' "$TMP/code" | tr '\n' '\0' | xargs -0 grep -a -l -E "$PHP_RUNS_NODE" 2>/dev/null)

# File names that are malware on their own, or worth a look.
cat "$TMP/name" "$TMP/code" "$TMP/font" > "$TMP/paths"
grep -E -f "$TMP/names_high" "$TMP/paths" | sort -u > "$TMP/names_hits"
while IFS= read -r f; do
  case "$f" in
    *temp_auto_push.bat|*temp_interactive_push.bat) high "worm propagation script: $f" ;;
    *) high "known malware file name: $f" ;;
  esac
done < "$TMP/names_hits"
while IFS= read -r f; do
  grep -q -x -F "$f" "$TMP/names_hits" && continue
  check "a file name the malware also uses (look at it): $f"
done < <(grep -E -f "$TMP/names_review" "$TMP/paths" | sort -u)
while IFS= read -r f; do
  case "$f" in */config.bat) check "possible worm file (look at it): $f" ;; esac
done < "$TMP/name"

# Known malicious files by SHA-256, whatever they are called: task files, fonts, build configs, files
# with implant names, implant files and npm's own files.
{ cat "$TMP/tasks" "$TMP/font" "$TMP/name" "$TMP/implant_files" "$TMP/npm_files"; grep -E "$CONFIG_RE" "$TMP/code"; } | sort -u > "$TMP/to_hash"
tr '\n' '\0' < "$TMP/to_hash" | xargs -0 $HASHCMD 2>/dev/null > "$TMP/hashed" || true
while IFS= read -r l; do high "$l"; done < <(
  awk 'NR == FNR { d = $0; sub(/^[0-9a-f]+[ \t]+/, "", d); bad[$1] = d; next }
       ($1 in bad) { p = $0; sub(/^[0-9a-f]+[ \t*]+/, "", p); print p ": exactly matches a known malicious file (" bad[$1] ")" }' "$TMP/hashes" "$TMP/hashed")
info "files compared with $(wc -l < "$TMP/hashes" | tr -d ' ') known malicious file hashes: $(wc -l < "$TMP/hashed" | tr -d ' ')"

# Packages: malicious names (any version) and hijacked releases (name@version).
awk -F'@' '{ v = $NF; n = substr($0, 1, length($0) - length(v) - 1); print n }' "$TMP/bad_versions" | sort -u > "$TMP/bad_version_names"
: > "$TMP/installed"
# Installed copies inside node_modules: the folder name is the package name.
awk '{ n = split($0, a, "/node_modules/"); if (n < 2) next; r = a[n]; if (r !~ /\/package\.json$/) next; sub(/\/package\.json$/, "", r);
       if (r ~ /\// && r !~ /^@[^\/]+\/[^\/]+$/) next; print r "\t" $0 }' "$TMP/pkg" > "$TMP/installed_names"
while IFS=$'\t' read -r name path; do
  v=$(grep -m1 -E '"version"[[:space:]]*:' "$path" 2>/dev/null | sed -E 's/.*"version"[[:space:]]*:[[:space:]]*"([^"]*)".*/\1/')
  printf '%s@%s\t%s\n' "$name" "$v" "$path" >> "$TMP/installed"
done < <(awk -F'\t' 'NR == FNR { want[$0] = 1; next } ($1 in want)' "$TMP/bad_version_names" "$TMP/installed_names")
awk -F'\t' 'NR == FNR { bad[$0] = 1; next } ($1 in bad) { print $2 ": installed copy of the malicious package " $1 }' "$TMP/bad_names" "$TMP/installed_names" > "$TMP/pkg_hits"
# Lockfiles: npm (v1 to v3) and yarn (v1 and berry) are read for name@version; pnpm and bun are searched.
grep -E '/(package-lock|npm-shrinkwrap|\.package-lock)\.json$' "$TMP/lock" | tr '\n' '\0' | xargs -0 awk '
  /^[ \t]*"[^"]+":[ \t]*\{[ \t]*$/ { k = $0; sub(/^[ \t]*"/, "", k); sub(/":[ \t]*\{[ \t]*$/, "", k); n = split(k, a, "node_modules/"); cur = a[n]; next }
  cur != "" && /^[ \t]*"version":[ \t]*"/ { v = $0; sub(/^[ \t]*"version":[ \t]*"/, "", v); sub(/".*$/, "", v); print cur "@" v "\t" FILENAME; cur = "" }' 2>/dev/null >> "$TMP/installed"
grep -E '/yarn\.lock$' "$TMP/lock" | tr '\n' '\0' | xargs -0 awk '
  /^[^ #\t].*:[ \t]*$/ { h = $0; sub(/:[ \t]*$/, "", h); split(h, s, ", "); x = s[1]; gsub(/"/, "", x); at = index(substr(x, 2), "@"); cur = (at > 0) ? substr(x, 1, at) : ""; next }
  cur != "" && /^[ \t]+version:?[ \t]/ { v = $0; sub(/^[ \t]+version:?[ \t]+"?/, "", v); sub(/"?[ \t]*$/, "", v); print cur "@" v "\t" FILENAME; cur = "" }' 2>/dev/null >> "$TMP/installed"
awk -F'\t' 'NR == FNR { bad[$0] = 1; next } ($1 in bad) { print $2 ": has the hijacked release " $1 }' "$TMP/bad_versions" "$TMP/installed" >> "$TMP/pkg_hits"
awk -F'\t' 'NR == FNR { bad[$0] = 1; next } { n = $1; sub(/@[^@]*$/, "", n) } (n in bad) { print $2 ": installs the malicious package " n }' "$TMP/bad_names" "$TMP/installed" >> "$TMP/pkg_hits"
awk '{ v = $0; sub(/.*@/, "", v); n = substr($0, 1, length($0) - length(v) - 1);
       printf "/%s@%s\t%s\n", n, v, $0; printf "\"%s@%s\t%s\n", n, v, $0; printf "'"'"'%s@%s\t%s\n", n, v, $0;
       printf " %s@%s:\t%s\n", n, v, $0; printf "/%s/%s:\t%s\n", n, v, $0; printf "\"%s\": \"%s\"\t%s\n", n, v, $0 }' "$TMP/bad_versions" > "$TMP/bad_version_map"
cut -f1 "$TMP/bad_version_map" > "$TMP/bad_version_strings"
while IFS= read -r f; do
  m=$(grep -o -F -f "$TMP/bad_version_strings" "$f" 2>/dev/null | head -1)
  [ -n "$m" ] || continue
  canon=$(awk -F'\t' -v m="$m" '$1 == m { print $2; exit }' "$TMP/bad_version_map")
  printf '%s: has the hijacked release %s\n' "$f" "${canon:-$m}" >> "$TMP/pkg_hits"
done < <(grep -E '/(pnpm-lock\.yaml|bun\.lock)$' "$TMP/lock"; grep -v '/node_modules/' "$TMP/pkg")
if [ -n "$BAD_NAMES_RE" ]; then
  while IFS= read -r f; do
    m=$(grep -o -E "\"($BAD_NAMES_RE)\"[[:space:]]*:" "$f" 2>/dev/null | sed -E 's/^"//; s/"[[:space:]]*:$//' | sort -u | head -3 | tr '\n' ' ')
    [ -n "$m" ] && printf '%s: depends on the malicious package %s\n' "$f" "$m" >> "$TMP/pkg_hits"
  done < <(grep -v '/node_modules/' "$TMP/pkg")
  while IFS= read -r f; do
    m=$(grep -o -E "(^|[ \"'/])($BAD_NAMES_RE)@" "$f" 2>/dev/null | sed -E "s#^[ \"'/]##; s#@\$##" | sort -u | head -3 | tr '\n' ' ')
    [ -n "$m" ] && printf '%s: installs the malicious package %s\n' "$f" "$m" >> "$TMP/pkg_hits"
  done < <(grep -E '/(pnpm-lock\.yaml|bun\.lock)$' "$TMP/lock")
fi
sort -u "$TMP/pkg_hits" > "$TMP/pkg_hits_u"
while IFS= read -r l; do high "$l"; done < "$TMP/pkg_hits_u"
# Packagist, Go and PyPI.
while IFS= read -r f; do
  if grep -q -E '"visanduma/nova-two-factor"[[:space:]]*:[[:space:]]*"dev-' "$f" 2>/dev/null ||
     awk '/"name": "visanduma\/nova-two-factor"/ { s = 1; next } s && /"version":/ { if ($0 ~ /"dev-/) hit = 1; s = 0 } END { exit !hit }' "$f" 2>/dev/null; then
    high "$f: uses a dev branch of visanduma/nova-two-factor, which carried the malware (Socket, Sep 2026)"
  elif grep -q -F 'visanduma/nova-two-factor' "$f" 2>/dev/null; then
    check "$f: uses visanduma/nova-two-factor; make sure it is a stable release, not a dev branch"
  fi
  grep -q -F '"sevenspan/' "$f" 2>/dev/null && check "$f: uses sevenspan packages, some of which carried the malware (Socket, Jul 2026); check the versions"
done < "$TMP/composer"
while IFS= read -r f; do
  grep -q -F 'github.com/Xpos587/' "$f" 2>/dev/null && high "$f: uses a Go module from Xpos587, an account that published the malware (Socket, Jul 2026)"
done < "$TMP/gomod"
while IFS= read -r f; do
  m=$(grep -o -i -E '(^|[^A-Za-z0-9_.-])(pybitjs|pyservercheck)([^A-Za-z0-9_.-]|$)' "$f" 2>/dev/null | head -1 | tr -d -c 'A-Za-z')
  [ -n "$m" ] && high "$f: depends on the malicious Python package $m"
done < "$TMP/pyman"
info "packages checked: $(wc -l < "$TMP/pkg" | tr -d ' ') package.json, $(wc -l < "$TMP/lock" | tr -d ' ') lockfiles, $(( $(wc -l < "$TMP/composer") + $(wc -l < "$TMP/gomod") + $(wc -l < "$TMP/pyman") )) other manifests"

while IFS= read -r f; do
  if grep -q -E "$WORM_SURE" "$f" 2>/dev/null; then
    check "$f: lists the worm's own files, so this project came from an infected computer. If anyone ran it before it was cleaned, treat that computer as infected"
  elif grep -q -E "$WORM_MAYBE" "$f" 2>/dev/null; then
    check "$f: lists config.bat or branch_structure.json, which the worm also adds"
  fi
done < "$TMP/gitignore"

while IFS= read -r f; do
  grep -q 'folderOpen' "$f" 2>/dev/null || continue
  cmd=$(grep -E '"(command|args)"' "$f" | tr -s ' ' | head -2 | tr '\n' ' ' | mask)
  if grep -q -i -E 'woff|ttf|otf|eot|llf|lkf|vercel\.app|curl|wget|\| *(ba)?sh|powershell|iex|node ' "$f"; then
    high "$f: VS Code task that runs a program as soon as the folder is opened: $cmd"
  else
    check "$f: VS Code task runs when the folder is opened: $cmd"
  fi
done < "$TMP/tasks"

n_fonts=0
while IFS= read -r f; do
  n_fonts=$((n_fonts+1))
  [ -s "$f" ] || continue   # empty, or gone since the walk (an app updating itself)
  case "$f" in
    *.llf|*.lkf)   # not real font formats: this malware's fake-font names
      if grep -a -q -E 'require|function|eval|global\[' "$f" 2>/dev/null; then high "$f: a 'font' file that is really JavaScript (the fake-font trick)"
      else check "$f: a fake font extension used by this malware (look at it)"; fi
      continue ;;
    *.eot)
      # A real .eot font has the magic "LP" at byte 34; icon fonts can contain words like "function".
      [ "$(dd if="$f" bs=1 skip=34 count=2 2>/dev/null | od -An -tx1 | tr -d ' \n')" = "4c50" ] && continue
      grep -a -q -E 'require\(|function|eval\(|global\[' "$f" 2>/dev/null && high "$f: a 'font' file that is really JavaScript (the fake-font trick)"
      continue ;;
  esac
  sig=$(head -c 4 "$f" 2>/dev/null | od -An -tx1 | tr -d ' \n')
  case "$sig" in
    774f4632|774f4646|00010000|74727565|4f54544f|74746366) ;;
    *) if grep -a -q -E 'require|function|eval|global\[' "$f" 2>/dev/null; then
         high "$f: a 'font' file that is really JavaScript (the fake-font trick)"
       else
         check "$f: not a real font file (starts with $sig)"
       fi ;;
  esac
done < "$TMP/font"
info "font files checked: $n_fonts"

# Zip archives (projects sent by clients or downloaded from GitHub).
if command -v unzip >/dev/null 2>&1; then
  if [ "$FULL" -eq 1 ]; then
    find "${HOMES[@]}" \( -name node_modules -o -name Library -o -name .Trash \) -prune -o -type f -name '*.zip' -size -200000k -print 2>/dev/null > "$TMP/zips"
  else
    find "$HOME/Downloads" "$HOME/Desktop" -maxdepth 2 -type f -name '*.zip' -size -200000k 2>/dev/null > "$TMP/zips"
  fi
  n_zips=0
  while IFS= read -r z; do
    n_zips=$((n_zips+1))
    unzip -Z1 "$z" 2>/dev/null | grep -E '(\.(m|c)?(j|t)sx?|\.php|/init|^init)$' | grep -v '/node_modules/' > "$TMP/zentries" || true
    while IFS= read -r e; do
      unzip -p "$z" "$e" > "$TMP/zfile" 2>/dev/null || continue
      r=$(reasons_for "$TMP/zfile")
      [ -n "$r" ] && high "$z -> $e: $r"
    done < "$TMP/zentries"
  done < "$TMP/zips"
  info "zip archives checked: $n_zips"
fi
n_denied=$(grep -c -E 'Permission denied|Operation not permitted' "$TMP/denied" 2>/dev/null); n_denied=${n_denied:-0}
if [ "$n_denied" -gt 0 ]; then
  info "folders the scan was not allowed to read: $n_denied (system-protected or other accounts' folders). Most common:"
  while read -r c p; do info "  $c under $p"; done < <(
    grep -E 'Permission denied|Operation not permitted' "$TMP/denied" |
      sed -E "s#^find: ##; s#: (Permission denied|Operation not permitted)\$##; s#^'##; s#'\$##" |
      awk -F/ '{ p = "/" $2 "/" $3 "/" $4; if (NF > 5) p = p "/" $5; print p }' | sort | uniq -c | sort -rn | head -8)
fi
say ""

# ---------------------------------------------------------------- 3. git history of every repo
say "== 3. Git branches and old commits (infected code waiting to be pulled, pushed or checked out) =="
# Read-only git: no hooks, no fsmonitor program, no pager.
G() { local repo=$1; shift; git --no-pager -c core.fsmonitor=false -c core.pager=cat -c core.hooksPath=/dev/null -C "$repo" "$@"; }
n_repos=0
if command -v git >/dev/null 2>&1; then
  while IFS= read -r repo; do
    [ -n "$repo" ] || continue
    n_repos=$((n_repos+1)); signal=0
    G "$repo" for-each-ref --format='%(objectname) %(refname:short)' refs/heads refs/remotes 2>/dev/null | sort -u -k1,1 > "$TMP/tips"
    while read -r tip ref; do
      [ -n "$tip" ] || continue
      while IFS= read -r p; do high "$repo (branch $ref): $p has hidden malware code"; signal=1; done < <(
        { G "$repo" grep -I -l -F -f "$TMP/markers" "$tip" -- '*.js' '*.mjs' '*.cjs' '*.ts' '*.jsx' '*.tsx' '*.php' 'init' '*/init' ':!*node_modules/*' 2>/dev/null | sed "s#^$tip:##"
          G "$repo" grep -I -l -E -f "$TMP/patterns" "$tip" -- '*.js' '*.mjs' '*.cjs' '*.ts' '*.jsx' '*.tsx' '*.json' 'init' '*/init' ':!*node_modules/*' 2>/dev/null | sed "s#^$tip:##"
          G "$repo" grep -I -E "$PAD" "$tip" -- '*.js' '*.mjs' '*.cjs' '*.ts' '*.php' 'init' '*/init' ':!*node_modules/*' 2>/dev/null |
            grep -a -v -F 'farzher was here' | cut -d: -f2; } | sort -u | head -5)
      while IFS= read -r p; do check "$repo (branch $ref): $p lists the worm's files (passed through an infected computer)"; signal=1; done < <(
        G "$repo" grep -l -E "$WORM_SURE" "$tip" -- '.gitignore' '*/.gitignore' 2>/dev/null | sed "s#^$tip:##" | head -2)
    done < "$TMP/tips"
    if [ "$HISTORY" -eq 1 ]; then
      old=$(G "$repo" log --all --reflog --no-textconv --format='%h %ad %an' --date=short -G"$HIST_RE" -- \
              '*.js' '*.mjs' '*.cjs' '*.ts' '*.jsx' '*.tsx' '*.php' 'init' '*/init' '.gitignore' '*/.gitignore' ':!*node_modules/*' 2>/dev/null |
            head -3 | tr '\n' ';' | sed 's/;$//; s/;/; /g')
      [ -n "$old" ] && { check "$repo: old commits carried the malware, even if it was cleaned since ($old). Whoever made or pulled them may have been infected"; signal=1; }
      # The worm rewrites the last commit with its original time but on a computer with another clock
      # (only commits from 2025 on are judged: the campaign is from 2025-26).
      clock=$(G "$repo" log --all --reflog --format='%h %at %ct %ai|%ci|%an|%cn|%ce' 2>/dev/null | awk -F'|' '
        { split($1, a, " "); d = a[2] - a[3]; if (d < 0) d = -d; n = split($2, c, " ");
          if (a[2] >= 1735689600 && d <= 5 && a[6] != c[n] && $3 == $4 && $5 !~ /noreply@github\.com/) print a[1] " " a[4] " (clock " a[6] " -> " c[n] ")" }' | sort -u | head -3 | tr '\n' ';' | sed 's/;$//; s/;/; /g')
      [ -n "$clock" ] && { check "$repo: commits rewritten with their original time copied onto another clock, the worm's trick ($clock)"; signal=1; }
    fi
    forced=$(G "$repo" reflog show --all --date=iso 2>/dev/null | grep -F 'forced-update' |
      sed -E 's/^[0-9a-f]+ ([^@]+)@\{([0-9-]+) .*/\1 on \2/' | sort -u | head -2 | tr '\n' ';' | sed 's/;$//; s/;/; /g')
    # Force-pushes are normal in many repos, so one is reported only next to another sign of the worm.
    [ -n "$forced" ] && [ "$signal" -eq 1 ] && check "$repo: a branch was also overwritten by a force-push ($forced). If nobody on your team did that, it may be the worm"
    envf=$(G "$repo" ls-files -- '.env' '*/.env' '.env.*' '*/.env.*' 2>/dev/null | grep -v -E '(^|/)\.env[^/]*(example|sample|template|dist|defaults)[^/]*$' | head -3 | tr '\n' ' ')
    [ -n "$envf" ] && check "$repo: a secrets file is committed to git ($envf). The worm takes .env out of .gitignore so secrets get pushed"
    if G "$repo" config --get-regexp '^remote\..*\.url$' 2>/dev/null | grep -q -E 'https?://[^/@[:space:]]+@'; then
      cred "$repo: a GitHub login (token) is saved in plain text in the repo's remote address"
    fi
  done < <(sort -u "$TMP/repo")
fi
info "git repos checked: $n_repos"
say ""

# ---------------------------------------------------------------- 4. logins the malware would steal
say "== 4. Logins on this computer that the malware steals (change them if anything above is HIGH) =="
for h in "${HOMES[@]}"; do
  [ -f "$h/.git-credentials" ] && cred "$h/.git-credentials holds git passwords or tokens in plain text"
  for k in "$h"/.ssh/*; do
    [ -f "$k" ] || continue
    head -1 "$k" 2>/dev/null | grep -q 'PRIVATE KEY' || continue
    if ssh-keygen -y -P '' -f "$k" >/dev/null 2>&1; then
      cred "SSH key without a passphrase (usable as soon as it is copied): $k"
    fi
  done
done
if command -v gh >/dev/null 2>&1; then
  while IFS= read -r l; do cred "GitHub CLI: $l"; done < <(gh auth status 2>&1 | grep -E 'Logged in to' | sed -E 's/^[^A-Za-z]*//')
fi
info "Also at risk: passwords and sessions saved in browsers, and .env files with API keys."
say ""

say "== Summary: $HIGH HIGH, $CHECK to check, $CREDS logins at risk =="
if [ "$HOST_HIGH" -gt 0 ]; then
  say "The malware ran on this computer (section 1). Disconnect it from the internet, do not sign in to anything"
  say "on it, and send this report. Change every login in section 4 from a different, clean computer."
elif [ "$HIGH" -gt 0 ]; then
  say "Infected code is stored on this computer (sections 2-3). Do not open, install or run those projects."
  say "If anyone ran one of them here, treat this computer as infected. Send this report."
elif [ "$CHECK" -gt 0 ]; then
  say "Nothing certain, but some items need a human look. Send this report."
else
  say "Nothing found."
fi
cp "$REPORT" "$FINAL_REPORT" 2>/dev/null && echo "Report saved: $FINAL_REPORT"
if [ -n "$OUT_EXTRA" ]; then
  if cp "$REPORT" "$OUT_EXTRA/$(basename "$FINAL_REPORT")" 2>/dev/null; then echo "Copy saved: $OUT_EXTRA/$(basename "$FINAL_REPORT")"
  else echo "Could not save a copy in $OUT_EXTRA. Send the report from the Desktop instead."; fi
fi
[ "$HIGH" -gt 0 ] && exit 1
[ "$CHECK" -gt 0 ] && exit 2
exit 0
}
