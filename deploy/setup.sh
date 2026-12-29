#!/bin/bash
# 把一台新的 Debian 13 或 Ubuntu 24.04 变成这个网站的机器：Node、cloudflared、网站本身和自动更新。
# 用 root 跑，和这个文件夹里的其他文件放在一起；改过文件以后再跑一次也没关系。
# 隧道的 token 不在仓库里，先放进 /etc/printingdemo/tunnel-token（README 有写）。
set -euo pipefail

if ! grep -q '[^[:space:]]' /etc/printingdemo/tunnel-token; then
    echo "Missing or empty tunnel token" >&2
    exit 1
fi

here=$(cd "$(dirname "$0")" && pwd)
export DEBIAN_FRONTEND=noninteractive

# 构建要用 1.2 GB 内存，2 GB 的机器会很紧，备一块交换空间
if [ -z "$(swapon --show --noheadings)" ] && [ ! -e /swapfile ]
then
    fallocate -l 2G /swapfile
    chmod 600 /swapfile
    mkswap /swapfile > /dev/null
    swapon /swapfile
    echo "/swapfile none swap sw 0 0" >> /etc/fstab
fi

apt-get -q update
apt-get -q -y install --no-install-recommends ca-certificates curl git gnupg unattended-upgrades

# Node 24 和 cloudflared 都从他们自己的软件源装
curl -fsSL https://deb.nodesource.com/gpgkey/nodesource.gpg.key | gpg --dearmor --yes -o /usr/share/keyrings/nodesource.gpg
echo "deb [signed-by=/usr/share/keyrings/nodesource.gpg] https://deb.nodesource.com/node_24.x nodistro main" > /etc/apt/sources.list.d/nodesource.list
curl -fsSL https://pkg.cloudflare.com/cloudflare-main.gpg -o /usr/share/keyrings/cloudflare-main.gpg
echo "deb [signed-by=/usr/share/keyrings/cloudflare-main.gpg] https://pkg.cloudflare.com/cloudflared any main" > /etc/apt/sources.list.d/cloudflared.list
apt-get -q update
apt-get -q -y install --no-install-recommends nodejs cloudflared

# 安全更新每天自己装，Node 和 cloudflared 也算在内
cat > /etc/apt/apt.conf.d/52printingdemo <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
Unattended-Upgrade::Origins-Pattern { "site=deb.nodesource.com"; "site=pkg.cloudflare.com"; };
CONF

# 对外只留 SSH：有些系统会开着局域网找名字的端口，这里用不到。
# 查域名一开始就走加密的 TCP：有些商家的防火墙挡住 UDP 的回复，普通查询要先白等十秒
if systemctl -q is-active systemd-resolved
then
    mkdir -p /etc/systemd/resolved.conf.d
    cat > /etc/systemd/resolved.conf.d/printingdemo.conf <<'CONF'
[Resolve]
LLMNR=no
MulticastDNS=no
DNS=1.1.1.1#cloudflare-dns.com 9.9.9.9#dns.quad9.net
Domains=~.
DNSOverTLS=yes
CONF
    systemctl restart systemd-resolved
fi

# 时钟跟着宿主机走。有些商家的防火墙会挡住网上对时的回复，时间会慢慢走偏
if [ -e /etc/chrony/chrony.conf ] && modprobe ptp_kvm 2> /dev/null && [ -e /dev/ptp0 ]
then
    echo ptp_kvm > /etc/modules-load.d/ptp_kvm.conf
    mkdir -p /etc/chrony/conf.d
    echo "refclock PHC /dev/ptp0 poll 3" > /etc/chrony/conf.d/ptp_kvm.conf
    grep -q "^confdir /etc/chrony/conf.d" /etc/chrony/chrony.conf || echo "confdir /etc/chrony/conf.d" >> /etc/chrony/chrony.conf
    systemctl restart chrony
fi

id printingdemo > /dev/null 2>&1 || useradd --system --create-home --home-dir /srv/printingdemo --shell /usr/sbin/nologin printingdemo
# 锁定管理员创建的服务目录本身，避免跟随目录里的可替换链接。
exec 9</srv/printingdemo
flock -w 1200 9
install -m 755 "$here/update.sh" /srv/printingdemo/update.sh
install -m 644 "$here"/printingdemo*.service "$here"/printingdemo*.timer /etc/systemd/system/
install -d -m 700 /etc/printingdemo
systemctl daemon-reload
systemctl enable -q printingdemo.service printingdemo-tunnel.service
systemctl restart printingdemo.service
exec 9>&-
systemctl enable -q --now printingdemo-update.timer
# 让构建和隧道并行启动，等待 oneshot 的最终结果，沿用服务自身的超时。
systemctl restart --no-block printingdemo-tunnel.service
systemctl start printingdemo-update.service || {
    echo "Update failed. Check journalctl -u printingdemo-update" >&2
    exit 1
}
systemctl start printingdemo-tunnel.service
systemctl is-active --quiet printingdemo-tunnel.service
echo "Tunnel connected"
exec 9</srv/printingdemo
flock -w 1200 9
cd /srv/printingdemo
[ ! -e pending ] && [ ! -e recovery ] || { echo "Release not confirmed" >&2; exit 1; }
release=$(readlink current)
pid=$(systemctl show printingdemo.service -p MainPID --value)
[ "$pid" = "$(cat pid)" ] && [ "$(readlink "/proc/$pid/cwd")" = "$PWD/$release" ] || exit 1
if [ -f current/public/release.txt ]; then
    marker=$(curl -fsS --max-time 5 http://127.0.0.1:3004/release.txt)
    [ "$marker" = "${release#releases/}" ] || exit 1
fi
code=$(curl -sS --max-time 5 -o /dev/null -w "%{http_code}" http://127.0.0.1:3004/)
[ "$code" = 200 ] || { echo "Homepage unavailable" >&2; exit 1; }
echo "Homepage ready"
