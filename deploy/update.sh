#!/bin/bash
# 由 printingdemo-update.timer 每分钟运行。切换前记录旧版，中断后先恢复。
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
flock -n 9 || exit 0

# 只停止仍在指定版本目录中运行的网站进程。
running()
{
    local pid
    pid=$(cat "$home/pid" 2>/dev/null) || return 1
    [[ "$pid" =~ ^[1-9][0-9]*$ ]] && [ "$(readlink "/proc/$pid/cwd")" = "$home/$1" ] || return 1
    echo "$pid"
}

opens()
{
    local page code
    for page in "${pages[@]}"; do
        code=$(curl -s -o /dev/null -w "%{http_code}" --max-time 10 "http://127.0.0.1:$1$page") || return 1
        [ "$code" = 200 ] || { echo "$page answered $code"; return 1; }
    done
}

# 旧版没有版本文件，回滚到旧版时靠工作目录核实。
ready()
{
    local base="http://127.0.0.1:$1" release=$2 marker pid
    for _ in $(seq 1 40); do
        if [ "$1" = "$spare" ]; then
            kill -0 "$try" 2>/dev/null || return 1
        elif ! pid=$(running "$release"); then
            sleep 0.5
            continue
        fi
        if [ -f "$home/$release/public/release.txt" ]; then
            marker=$(curl -fs --max-time 2 "$base/release.txt") && [ "$marker" = "${release#releases/}" ] || { sleep 0.5; continue; }
        else
            curl -fs --max-time 2 "$base/" >/dev/null || { sleep 0.5; continue; }
        fi
        opens "$1" || return 1
        if [ "$1" = "$spare" ]; then kill -0 "$try"; else [ "$(running "$release")" = "$pid" ]; fi
        return
    done
    return 1
}

switch_to()
{
    ln -sfn "$1" current.new || return 1
    mv -T current.new current
}

rollback()
{
    local prior candidate pid
    read -r prior candidate < pending || return 1
    if [ "$prior" = - ]; then
        if [ "$(readlink current)" = "$candidate" ]; then unlink current || return 1; fi
    else
        switch_to "$prior" || return 1
    fi
    if pid=$(running "$candidate"); then
        kill "$pid" || return 1
        for _ in $(seq 1 40); do
            running "$candidate" >/dev/null || break
            sleep 0.5
        done
        if running "$candidate" >/dev/null; then return 1; fi
    fi
    if [ "$prior" != - ]; then ready "$port" "$prior" || return 1; fi
    unlink pending
}

if [ -f pending ]; then
    echo "Recovering interrupted update"
    rollback || { echo "Recovery failed, keeping both releases" >&2; exit 1; }
fi

new=$(git ls-remote "$source" "refs/heads/$branch" | cut -f1)
[[ "$new" =~ ^[a-f0-9]{40}$ ]] || { echo "Missing revision"; exit 1; }
next=releases/$new
old=$(readlink current || true)
if [ -n "$old" ] && [ ! -d "$old" ]; then unlink current; old=; fi
if [ "$old" = "$next" ]; then
    running "$old" >/dev/null || { echo "Cannot verify running version" >&2; exit 1; }
    exit 0
fi
[ "$(cat failed 2>/dev/null || true)" = "$new" ] && exit 0

begun=$(date +%s)
echo "Building ${new:0:7}"
if running "$next" >/dev/null; then echo "Release still running" >&2; exit 1; fi
rm -rf "$next"
git clone -q --depth 1 --branch "$branch" "$source" "$next"
[ "$(git -C "$next" rev-parse HEAD)" = "$new" ]
cd "$next"

# 下载失败留给下一次轮询。只有构建本身失败才跳过该提交。
yarn=$(npx --yes --package=yarn@1.22.22 -c 'command -v yarn')
if [ -n "$old" ] && cmp -s yarn.lock "$home/$old/yarn.lock" && [ -d "$home/$old/node_modules" ]; then
    cp -al "$home/$old/node_modules" node_modules
else
    "$yarn" install --frozen-lockfile --non-interactive --silent
fi
if [ -n "$old" ] && [ -d "$home/$old/.next/cache" ]; then
    mkdir -p .next
    cp -a "$home/$old/.next/cache" .next/cache
fi
echo "$new" > public/release.txt
if ! "$yarn" --silent build > build.log 2>&1; then
    tail -30 build.log
    echo "$new" > "$home/failed"
    exit 1
fi

# 仅继承新版本没有的资源。首次退役时开始计时，以后保留原退役时间。
if [ -n "$old" ]; then
    prior="$home/$old"
    find "$prior/.next/static" "$prior/public/fonts/ui" -type f -print0 > assets.list
    while IFS= read -r -d '' file; do
        path=${file#"$prior/"}
        [ ! -e "$path" ] || continue
        stamp="retired/$path"
        if [ -f "$prior/$stamp" ] && [ -n "$(find "$prior/$stamp" -mtime +30 -print)" ]; then continue; fi
        mkdir -p "$(dirname "$path")" "$(dirname "$stamp")"
        cp -a "$file" "$path"
        if [ -f "$prior/$stamp" ]; then cp -a "$prior/$stamp" "$stamp"; else touch "$stamp"; fi
    done < assets.list
fi

node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$spare" > start.log 2>&1 9>&- &
try=$!
stop_try() { kill "$try" 2>/dev/null || true; wait "$try" 2>/dev/null || true; }
trap stop_try EXIT
ready "$spare" "$next"
stop_try
trap - EXIT

cd "$home"
if [ -n "$old" ]; then pid=$(running "$old"); fi
echo "${old:--} $next" > pending.new
mv -T pending.new pending
if switch_to "$next" && { [ -z "$old" ] || kill "$pid"; } && ready "$port" "$next"; then
    unlink pending
else
    echo "Switch failed, rolling back" >&2
    rollback || echo "Recovery failed, keeping both releases" >&2
    exit 1
fi
rm -f failed
echo "Version ${new:0:7} is online after $(($(date +%s) - begun)) seconds"

# 只留最近三版
ls -1dt releases/* | tail -n +4 | while read -r gone; do [ "$gone" = "$next" ] || rm -rf "${home:?}/$gone"; done
