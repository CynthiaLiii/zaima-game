# 模擬四份並行＋因果稽核
mkdir -p tools/shots
rm -f tools/part?.json
for i in 1 2 3 4; do node tools/sim.js 20000 $i > tools/shots/sim$i.txt 2>&1 & done; node tools/audit.js > tools/shots/audit.txt 2>&1 & wait
tail -4 tools/shots/audit.txt; node tools/merge.js 2>&1 | head -60; head -27 tools/shots/sim1.txt; grep -h 不合 tools/shots/sim?.txt
