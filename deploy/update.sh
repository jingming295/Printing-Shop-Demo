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

# 服务先 cd 再写 pid。交接时不能把还未登记的进程当成已经退出。
occupied()
{
    local cwd
    for cwd in /proc/[0-9]*/cwd; do
        if [[ "$cwd" -ef "$home/$1" ]]; then return 0; fi
    done
    return 1
}

listening() { (exec 8<>"/dev/tcp/127.0.0.1/$port") 2>/dev/null; }

stop_release()
{
    local pid
    pid=$(running "$1") || return 1
    [ "$pid" = "$2" ] && kill "$pid"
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
    # 链接已切回，等进入候选目录的进程完成登记后再停止它。
    for _ in $(seq 1 40); do
        if pid=$(running "$candidate"); then
            stop_release "$candidate" "$pid" || return 1
            break
        fi
        occupied "$candidate" || break
        sleep 0.5
    done
    for _ in $(seq 1 40); do
        occupied "$candidate" || break
        sleep 0.5
    done
    if occupied "$candidate"; then return 1; fi
    if [ "$prior" != - ]; then
        ready "$port" "$prior" || return 1
    elif listening; then
        return 1
    fi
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
    ready "$port" "$old" || { echo "Running release unhealthy" >&2; exit 1; }
    exit 0
fi
[ "$(cat failed 2>/dev/null || true)" = "$new" ] && exit 0

begun=$(date +%s)
if [ -s retry ]; then
    read -r revision phase attempts until_time < retry
    if [ "$revision" = "$new" ] && (( begun < until_time )); then
        echo "Postponing ${new:0:7} after $attempts failures in $phase" >&2
        exit 1
    fi
fi

# 同一阶段连续失败时逐步放慢重试。只清理本次尚未被引用的候选目录。
finish()
{
    local status=$? count=1 delay=0
    if [ -n "${try:-}" ]; then stop_try; fi
    cd "$home"
    if [ "$status" = 0 ]; then return; fi
    if [ "${revision:-}" = "$new" ] && [ "$phase" = "$stage" ]; then
        count=$((attempts + 1))
        if (( count > 6 )); then count=6; fi
        delay=$((60 << (count - 1)))
    fi
    echo "$new $stage $count $(($(date +%s) + delay))" > retry.new
    mv -T retry.new retry
    echo "Update ${new:0:7} failed in $stage, retry delay ${delay}s" >&2
    if [ ! -e pending ] && [ "$(readlink current || true)" != "$next" ] && ! occupied "$next"; then
        rm -rf "${home:?}/$next"
    fi
}

echo "Building ${new:0:7}"
if occupied "$next"; then echo "Release still running" >&2; exit 1; fi
stage=clone
try=
trap finish EXIT
rm -rf "$next"
git clone -q --depth 1 --branch "$branch" "$source" "$next"
[ "$(git -C "$next" rev-parse HEAD)" = "$new" ]
cd "$next"

# 下载失败留给下一次轮询。只有构建本身失败才跳过该提交。
stage=install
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
stage=build
if ! "$yarn" --silent build > build.log 2>&1; then
    tail -30 build.log
    echo "$new" > "$home/failed"
    exit 1
fi

# 仅继承新版本没有的资源。首次退役时开始计时，以后保留原退役时间。
if [ -n "$old" ]; then
    prior="$home/$old"
    stage=assets
    find "$prior/.next/static" -type f -print0 > assets.list
    if [ -d "$prior/public/fonts" ]; then
        find "$prior/public/fonts" -type f \( -name '*.woff' -o -name '*.woff2' \) -print0 >> assets.list
    fi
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

stage=preview
node node_modules/next/dist/bin/next start -H 127.0.0.1 -p "$spare" > start.log 2>&1 9>&- &
try=$!
stop_try() { kill "$try" 2>/dev/null || true; wait "$try" 2>/dev/null || true; }
ready "$spare" "$next"
stop_try
try=

cd "$home"
stage=switch
pid=
if [ -n "$old" ] && ! pid=$(running "$old"); then
    if occupied "$old" || listening; then
        echo "Cannot identify old service" >&2
        exit 1
    fi
fi
echo "${old:--} $next" > pending.new
mv -T pending.new pending
if switch_to "$next" && { [ -z "$pid" ] || stop_release "$old" "$pid"; } && ready "$port" "$next"; then
    unlink pending
else
    echo "Switch failed, rolling back" >&2
    rollback || echo "Recovery failed, keeping both releases" >&2
    exit 1
fi
trap - EXIT
rm -f failed retry
echo "Version ${new:0:7} is online after $(($(date +%s) - begun)) seconds"

# 只留最近三版
ls -1dt releases/* | tail -n +4 | while read -r gone; do
    [ "$gone" = "$next" ] || [ "$gone" = "$old" ] || occupied "$gone" || rm -rf "${home:?}/$gone"
done
