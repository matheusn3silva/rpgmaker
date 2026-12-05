#!/usr/bin/env bash
# Prepara uma VM nova (Ubuntu 22.04/24.04, ARM ou x86) para rodar o RPG Maker.
# Rode UMA vez, logado por SSH:  bash deploy/setup-vm.sh
set -euo pipefail

echo "==> Atualizando o sistema"
sudo apt-get update -y
sudo apt-get upgrade -y

echo "==> Instalando o Docker (script oficial)"
if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sudo sh
fi
sudo usermod -aG docker "$USER"

echo "==> Liberando as portas 80 e 443 no firewall da própria VM"
# As imagens Ubuntu da Oracle vêm com regras de iptables que só liberam o SSH (22).
# (Na Oracle também é preciso liberar 80 e 443 na "Security List" da rede: ver DEPLOY.md.)
for port in 80 443; do
  if ! sudo iptables -C INPUT -p tcp --dport "$port" -j ACCEPT 2>/dev/null; then
    sudo iptables -I INPUT 1 -p tcp --dport "$port" -j ACCEPT
  fi
done
sudo iptables -C INPUT -p udp --dport 443 -j ACCEPT 2>/dev/null || sudo iptables -I INPUT 1 -p udp --dport 443 -j ACCEPT
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y iptables-persistent
sudo netfilter-persistent save

echo "==> Atualizações de segurança automáticas"
sudo DEBIAN_FRONTEND=noninteractive apt-get install -y unattended-upgrades
sudo dpkg-reconfigure -f noninteractive unattended-upgrades

echo
echo "Pronto. Saia e entre de novo no SSH (para o grupo docker valer) e siga o DEPLOY.md."
