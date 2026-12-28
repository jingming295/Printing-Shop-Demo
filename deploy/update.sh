#!/bin/bash
# 看 GitHub 上有没有新版本。有就在旁边构建，确认打得开，再换上去；中间出任何错，网站照旧用原来那一版。
# 由 printingdemo-update.timer 每分钟跑一次，用没有特权的 printingdemo 用户。
set -euo pipefail

home=${HOME_DIR:-/srv/printingdemo}
source=${SOURCE:-https://github.com/jingming295/Printing-Shop-Demo.git}
branch=${BRANCH:-master}
port=${PORT:-3004}
spare=${SPARE:-3005}
pages=(/ /zh/products /ms/products/business-cards /editor /seller)

mkdir -p "$home/releases"
cd "$home"
exec 9>lock
flock -n 9 || exit 0 # 上一次还没做完

new=$(git ls-remote "$source" "refs/heads/$branch" | cut -f1)
[ -n "$new" ] || { echo "GitHub did not answer"; exit 1; }
old=$(readlink current || true)
[ "$old" = "releases/$new" ] && exit 0
[ "$(cat failed 2>/dev/null || true)" = "$new" ] && exit 0 # 这一版试过了不行，等下一版

begun=$(date +%s)
next=releases/$new
try= # 试跑新版本的那个进程

stop_try() { [ -z "$try" ] || { kill "$try" 2>/dev/null && wait "$try" 2>/dev/null; try=; } || true; }
give_up()
{
    stop_try
    echo "$new" > "$home/failed"
    rm -rf "${home:?}/$next"
    echo "Version ${new:0:7} was not put online. The site still runs ${old:-nothing}."
}
trap give_up ERR

# 每一页都要回答 200
opens()
{
    local page code
    for page in "${pages[@]}"
    do
        code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://127.0.0.1:$1$page" || true)
        [ "$code" = 200 ] || { echo "$page answered $code"; return 1; }
    done
}
wait_for() { for _ in $(seq "$2"); do curl -fs -o /dev/null --max-time 2 "http://127.0.0.1:$1/" && return 0; sleep 0.5; done; return 1; }

echo "Building ${new:0:7}"
rm -rf "$next"
git clone -q --depth 1 --branch "$branch" "$source" "$next"
[ "$(git -C "$next" rev-parse HEAD)" = "$new" ] # 刚好又推了一次的话，下一分钟再来
cd "$next"

# 依赖没变就直接接过来（硬链接，不占地方），图片缓存也接过来，换上去以后第一个人打开也快
if [ -n "$old" ] && cmp -s yarn.lock "$home/$old/yarn.lock" && [ -d "$home/$old/node_modules" ]; then cp -al "$home/$old/node_modules" node_modules
else npx --yes yarn@1.22.22 install --frozen-lockfile --non-interactive --silent; fi
[ -n "$old" ] && [ -d "$home/$old/.next/cache" ] && mkdir -p .next && cp -a "$home/$old/.next/cache" .next/cache
npx --yes yarn@1.22.22 --silent build > build.log 2>&1 || { tail -30 build.log; false; }

# 更新时还开着旧页面的人，继续拿得到旧的文件；一个月以后才清掉
if [ -n "$old" ]
then
    cp -a -n "$home/$old/.next/static/." .next/static/
    find .next/static -type f -mtime +30 -delete
fi

node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$spare" > start.log 2>&1 9>&- &
try=$!
wait_for "$spare" 60
opens "$spare"
stop_try

# 换上去。网站的进程一停，systemd 马上用 current 指着的新版本再开
restart() { local pid; pid=$(cat "$home/pid" 2>/dev/null || true); [ -z "$pid" ] || kill "$pid" 2>/dev/null || true; }
cd "$home"
ln -sfn "$next" current.new && mv -T current.new current
restart
sleep 1
if ! { wait_for "$port" 20 && opens "$port"; }
then
    [ -z "$old" ] || { ln -sfn "$old" current.new && mv -T current.new current; restart; }
    false
fi
trap - ERR
rm -f failed
echo "Version ${new:0:7} is online after $(($(date +%s) - begun)) seconds"

# 只留最近三版
ls -1dt releases/* | tail -n +4 | while read -r gone; do [ "$gone" = "$next" ] || rm -rf "${home:?}/$gone"; done
