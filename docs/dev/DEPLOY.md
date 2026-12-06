# Produção numa máquina só (seu PC hoje, uma nuvem amanhã)

Tudo roda numa máquina: site, API, banco, fotos e backup. A API e o banco ficam lado a lado, e acaba a demora de quando cada parte ficava num provedor (Vercel + backend + Supabase).

A mesma configuração serve para o **seu PC** e para **qualquer nuvem**. Muda só a "porta de entrada":

```
                    ┌────────────── a máquina (PC ou nuvem) ──────────────┐
Jogadores ─► Cloudflare ══ túnel ══► tunnel (cloudflared) ─┐               │
   (entrada "tunnel": nenhuma porta aberta)                ├─► frontend    │
                                                           │   (nginx)     │
Jogadores ─► :443 ─────────────────► caddy (HTTPS) ────────┤               │
   (entrada "caddy": nuvem com IP público)                 └─► backend ─► db (Postgres)
                    │  data/uploads (fotos)   BACKUP_DIR (backup diário)    │
                    └──────────────────────────────────────────────────────┘
   rpgmaker.net.br → frontend        api.rpgmaker.net.br → backend (API + WebSocket da mesa)
```

| Arquivo | Para quê |
|---|---|
| `docker-compose.prod.yml` | Os serviços. A entrada é escolhida por `COMPOSE_PROFILES` (`tunnel` ou `caddy`) |
| `.env.prod.example` | Modelo das configurações e segredos (o `.env.prod` fica só na máquina) |
| `deploy/update.sh` | Sobe ou atualiza para a última versão da `main` |
| `deploy/import-supabase.sh` | Traz os dados e as fotos da produção antiga (Supabase), uma vez |
| `deploy/export.sh` / `deploy/restore.sh` | Pacote de mudança: leva banco e fotos de uma máquina para outra |
| `deploy/setup-vm.sh` | Prepara uma VM Linux nova (só nuvem) |
| `deploy/Caddyfile` | Configuração do Caddy (só na entrada `caddy`) |

> **Só faça isso quando decidir lançar.** Até lá, a produção antiga (Vercel + Supabase) continua como está.

---

## Parte A: no seu PC (Windows + Docker Desktop + Cloudflare Tunnel)

O **Cloudflare Tunnel** é grátis. O próprio PC abre uma conexão de saída até a Cloudflare, e ela entrega os acessos dos jogadores por esse "túnel". Assim:
- não precisa abrir portas no roteador nem ter IP fixo;
- a Cloudflare cuida do HTTPS;
- o IP da sua casa não aparece para ninguém.

**Limites:**
- **o PC precisa estar ligado** para o site funcionar;
- a velocidade depende do upload da sua internet.

### A1. Passar o domínio para a Cloudflare (DNS)

1. Crie uma conta grátis em <https://dash.cloudflare.com> (não pede cartão).
2. **Add a domain** → `rpgmaker.net.br` → plano **Free**.
3. A Cloudflare tenta copiar os registros DNS atuais. **Apague** os registros de `rpgmaker.net.br`, `www` e `api` que apontam para a Vercel ou para o backend antigo (o túnel cria os novos). Guarde os registros de e-mail (MX, TXT/SPF, DKIM do Resend): o envio de e-mails depende deles.
4. Ela mostra dois **nameservers** (ex.: `ana.ns.cloudflare.com`). No **Registro.br** → seu domínio → **DNS → Alterar servidores DNS**, troque pelos dois da Cloudflare.
5. Espere o domínio ficar **Active** na Cloudflare. Ela manda um e-mail; pode levar de minutos a algumas horas.

> Enquanto você não apagar os registros antigos, o site antigo continua no ar. Faça os passos A1 a A6 e só no fim troque o DNS para o túnel.

### A2. Criar o túnel

1. No painel da Cloudflare: **Zero Trust** (pode pedir para escolher um nome de equipe; o plano Free basta) → **Networks → Tunnels → Create a tunnel** → **Cloudflared** → nome `rpgmaker`.
2. A tela de instalação mostra um comando com um token enorme (`eyJ...`). **Copie só o token**: ele vai para o `.env.prod` (A5). Não precisa instalar nada no Windows, porque o cloudflared roda dentro do Docker.
3. Avance para **Public hostnames** (em painéis novos: **Published application routes**) e adicione dois:

| Subdomain | Domain | Type | URL |
|---|---|---|---|
| *(vazio)* | `rpgmaker.net.br` | HTTP | `frontend:80` |
| `api` | `rpgmaker.net.br` | HTTP | `backend:3000` |

4. **www (opcional):** adicione um terceiro hostname `www` → HTTP → `frontend:80`. Depois, em **Rules → Redirect Rules**, use o modelo **"Redirect from WWW to root"**. Sem o redirecionamento, o login não funciona pelo `www`.

Os nomes `frontend` e `backend` são os dos containers: o cloudflared os enxerga dentro do Docker.

### A3. Preparar o PC

1. **Docker Desktop** → Settings → General → marque **"Start Docker Desktop when you sign in"**. Os containers voltam sozinhos quando o Docker abre.
2. **Energia:** Configurações → Sistema → Energia → **Suspender: Nunca** (na tomada). Desligar a tela pode.
3. **Windows Update:** defina o **horário ativo** cobrindo os horários das sessões, para ele não reiniciar no meio do jogo.
4. Depois de um reinício, **entre no Windows** para o Docker Desktop abrir. Até lá, o site fica fora do ar.
5. **Memória do Docker:** depende do motor escolhido no Docker Desktop.
   - **Docker VMM** (Windows 11 recente): o limite é o de **Settings → Resources** (ex.: 6 GB de memória e 8 CPUs). O `.wslconfig` não vale para ele.
   - **WSL2:** sem configuração, a máquina virtual pode usar até metade da RAM e não devolve o cache ao Windows. Crie `C:\Users\SEU_USUARIO\.wslconfig`:

   ```ini
   [wsl2]
   memory=6GB
   swap=4GB

   [experimental]
   autoMemoryReclaim=dropCache
   sparseVhd=true
   ```

   Feche o Docker Desktop, rode `wsl --shutdown` no PowerShell e abra o Docker de novo. Em **Settings → Resources**, deixe o **Resource Saver** ligado. A produção usa cerca de 200 MB; cada container tem um teto (`mem_limit` no `docker-compose.prod.yml`).
6. **Ambiente de teste:** os containers dele não sobem sozinhos. Pare-o (`docker compose stop` na pasta de sempre) quando não estiver testando, principalmente durante as sessões.

### A4. Uma pasta só para a produção

**Não use a pasta onde você programa.** O `update.sh` troca para a branch `main`, e ele se recusa a rodar se houver alterações não commitadas. No **Git Bash** (a pasta fica dentro do seu usuário, ex.: `C:\Users\voce\rpgmaker-prod`):

```bash
git clone https://github.com/matheusn3silva/rpgmaker.git ~/rpgmaker-prod
cd ~/rpgmaker-prod
```

O ambiente de teste (na pasta de sempre) e a produção podem rodar juntos: são projetos separados no Docker e a produção não usa nenhuma porta do PC. Eles só dividem a memória.

### A5. Configurar o `.env.prod`

```bash
cp .env.prod.example .env.prod
openssl rand -hex 24         # copie para POSTGRES_PASSWORD
openssl rand -hex 32         # copie para JWT_SECRET
notepad .env.prod
```

| Variável | O que pôr |
|---|---|
| `DOMAIN` | `rpgmaker.net.br` |
| `COMPOSE_PROFILES` | `tunnel` |
| `CLOUDFLARE_TUNNEL_TOKEN` | o token do passo A2 |
| `POSTGRES_PASSWORD` / `JWT_SECRET` | os gerados acima. Com um `JWT_SECRET` novo, todo mundo entra de novo uma vez |
| `BACKUP_DIR` | **uma pasta do OneDrive ou Google Drive**, ex.: `C:/Users/SEU_USUARIO/OneDrive/rpgmaker-backups`. Assim os backups diários vão também para fora do PC |
| `RESEND_API_KEY` / `EMAIL_FROM` | os mesmos da produção atual |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | os mesmos da produção atual (ou vazio) |

### A6. Subir

**Trazendo os dados da produção antiga (Supabase):** veja a [seção 7a](#7a-trazendo-os-dados-da-produção-antiga-supabase). O comando é o mesmo no Git Bash.

**Começando do zero:**

```bash
bash deploy/update.sh
```

> **Versão que ainda não está na `main`:** o `update.sh` usa a `main`. Para subir uma branch (ex.: enquanto os PRs não foram mesclados), use `BRANCH=nome-da-branch bash deploy/update.sh`. Depois que a `main` receber a versão, volte ao comando sem `BRANCH`.

Para conferir, `docker compose -f docker-compose.prod.yml --env-file .env.prod ps` precisa mostrar tudo como "running". No painel da Cloudflare, o túnel fica **HEALTHY**. Abra `https://rpgmaker.net.br`, entre, abra uma ficha e uma mesa (o selo **Ao vivo** precisa aparecer).

Depois faça os [ajustes fora da máquina](#8-ajustes-fora-da-máquina).

---

## Parte B: numa nuvem (Oracle Cloud, outro VPS Linux)

Qualquer VM com Ubuntu e uns 2 GB de RAM serve. Duas entradas possíveis:
- **`tunnel` (mais simples):** o mesmo túnel da Parte A. Não precisa abrir portas nem mudar o DNS de novo. A VM só precisa de internet.
- **`caddy`:** sem Cloudflare. O DNS aponta direto para o IP da VM, e o Caddy emite o HTTPS (Let's Encrypt). Exige as portas 80 e 443 abertas.

### B1. Criar a VM (exemplo: Oracle Cloud Always Free)

1. Conta em <https://www.oracle.com/cloud/free/>. O cartão é só para verificação. A **região principal** (São Paulo ou Vinhedo) **não pode ser trocada depois**.
2. **Compute → Instances → Create instance**: Ubuntu 24.04, shape **Ampere VM.Standard.A1.Flex**, 2 OCPU / 12 GB, "Assign a public IPv4 address", baixe a chave SSH.
3. **Só na entrada `caddy`:** em Subnet → Security Lists → Add Ingress Rules (Source `0.0.0.0/0`), libere TCP 80, TCP 443 e UDP 443.

### B2. Preparar e subir

```bash
ssh -i ssh-key-rpgmaker.key ubuntu@IP_DA_VM
git clone https://github.com/matheusn3silva/rpgmaker.git && cd rpgmaker
bash deploy/setup-vm.sh      # Docker, firewall da VM (80/443), atualizações automáticas
exit                         # entre de novo para o grupo "docker" valer
```

Configure o `.env.prod` como no A5, com duas diferenças:
- `BACKUP_DIR=./data/backups`;
- se escolher `caddy`: `COMPOSE_PROFILES=caddy`, preencha `ACME_EMAIL` e crie no DNS registros **A** para `@`, `www` e `api` apontando para o IP da VM. Na Cloudflare, deixe os três com a **nuvem cinza (DNS only)**.

Depois, para uma instalação nova, rode `bash deploy/update.sh`. Se estiver vindo do PC, siga a Parte C.

---

## Parte C: mudar de máquina (ex.: do PC para a nuvem)

O `deploy/export.sh` gera um **pacote de mudança** com o banco e as fotos. O `deploy/restore.sh` coloca o pacote na máquina nova. Os endereços das fotos não mudam, porque continuam em `https://api.DOMAIN/uploads/...`.

1. **Máquina nova:** clone e configure o `.env.prod` (Parte B), com o **mesmo `DOMAIN`**. Para ninguém precisar entrar de novo, use também o mesmo `JWT_SECRET`.
2. **Máquina antiga:** pare o app (para ninguém salvar nada durante a mudança) e gere o pacote:

   ```bash
   C="docker compose -f docker-compose.prod.yml --env-file .env.prod"
   $C stop tunnel caddy frontend backend
   bash deploy/export.sh            # → data/export/rpgmaker-AAAA-MM-DD_HHMM/
   ```

3. Copie a pasta do pacote para a máquina nova (do PC para a VM):

   ```bash
   scp -i ssh-key-rpgmaker.key -r data/export/rpgmaker-AAAA-MM-DD_HHMM ubuntu@IP_DA_VM:rpgmaker/data/
   ```

4. **Máquina nova:**

   ```bash
   bash deploy/restore.sh data/rpgmaker-AAAA-MM-DD_HHMM
   ```

   O script recusa se o banco da máquina nova já tiver dados (`FORCE=1` apaga e restaura). No fim, mostra quantos erros houve (o esperado é 0).

5. **A entrada:**
   - **Túnel:** o mesmo token funciona na máquina nova e mais nada muda. **Deixe a antiga desligada:** duas máquinas no mesmo túnel dividiriam os jogadores entre bancos diferentes.
   - **Caddy:** aponte o DNS para o IP da VM.
6. Confirme que está tudo certo. Na máquina antiga: `$C down` (sem `-v`, para manter o banco antigo como cópia por um tempo). Apague o pacote das duas máquinas, porque ele tem dados pessoais.

---

## 7. Dados da produção antiga

### 7a. Trazendo os dados da produção antiga (Supabase)

Copia o banco (contas, fichas, mesas, sistemas…) e as fotos e troca os endereços das fotos para o disco novo. Rode **uma vez**, na pasta da produção, com o banco novo ainda vazio:

```bash
SUPABASE_DB_URL='postgresql://...' SUPABASE_URL='https://SEU-PROJETO.supabase.co' bash deploy/import-supabase.sh
```

- `SUPABASE_DB_URL`: Supabase → Project Settings → Database → **Connection string → URI**. Use a do "Session pooler" se a direta não conectar: a direta só funciona por IPv6.
- `SUPABASE_URL`: Supabase → Project Settings → API → **Project URL**.

O script:
1. sobe só o banco novo e recusa importar se ele já tiver dados;
2. copia as tabelas do app;
3. sobe tudo, e o backend aplica as migrations novas;
4. baixa as fotos e os mapas para `data/uploads` e troca os endereços no banco.

Ele mostra quantos erros houve (o esperado é 0) e quantas fotos copiou. Se alguma foto falhar, o endereço antigo é mantido. Para tentar de novo só as fotos:

```bash
ONLY_PHOTOS=1 SUPABASE_URL='https://SEU-PROJETO.supabase.co' bash deploy/import-supabase.sh
```

Quando estiver tudo certo, apague a cópia: `rm -rf data/import` (ela tem dados pessoais).

**Importou para testar e quer os dados mais novos no dia da troca do DNS?** Quem usou o site antigo depois da importação salvou coisas que ainda não vieram. Apague o banco da produção nova e importe de novo:

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod down -v   # -v apaga o banco NOVO (as fotos em data/uploads ficam)
SUPABASE_DB_URL='postgresql://...' SUPABASE_URL='https://SEU-PROJETO.supabase.co' bash deploy/import-supabase.sh
```

## 8. Ajustes fora da máquina

1. **Google Cloud Console** → APIs e serviços → Credenciais → o cliente OAuth. Em "URIs de redirecionamento autorizados", confira se está `https://api.rpgmaker.net.br/auth/google/callback`.
2. **Resend:** o domínio do `EMAIL_FROM` continua verificado, desde que os registros de e-mail (MX/TXT) tenham ido junto para a Cloudflare.
3. Depois de testar com calma: **desligue o projeto na Vercel e o backend antigo**. Pause o Supabase só depois de conferir que as fotos e os dados vieram todos.

---

## Atualizar para uma versão nova

Quando a `develop` for para a `main`, na pasta da produção:

```bash
bash deploy/update.sh
```

O script baixa a `main`, reconstrói as imagens e sobe tudo. As migrations rodam sozinhas e o app fica fora do ar por alguns segundos. Faça isso fora do horário das sessões.

Antes de atualizar, guarde uma cópia completa (banco + fotos) com `bash deploy/export.sh`: se a versão nova der problema, `deploy/restore.sh` volta tudo. Se o build falhar, os containers antigos continuam no ar.

## Backups

- Todo dia o serviço `backup` grava `rpgmaker-AAAA-MM-DD.sql.gz` em `BACKUP_DIR` e apaga os com mais de 14 dias.
- O backup diário é **só do banco**. As fotos ficam em `data/uploads`. Para uma cópia completa (banco + fotos), rode `bash deploy/export.sh` de vez em quando e guarde o pacote fora da máquina.
- **No PC:** com `BACKUP_DIR` numa pasta do OneDrive ou Google Drive, a cópia sai da máquina sozinha.
- **Na nuvem:** copie para o seu PC de vez em quando:

  ```bash
  scp -i ssh-key-rpgmaker.key -r ubuntu@IP_DA_VM:rpgmaker/data/backups ./backups-rpgmaker
  ```

### Restaurar um backup

Isto **apaga o banco atual** e põe o do backup no lugar:

```bash
FORCE=1 bash deploy/restore.sh data/backups/rpgmaker-AAAA-MM-DD.sql.gz      # só o banco
FORCE=1 bash deploy/restore.sh data/export/rpgmaker-AAAA-MM-DD_HHMM         # pacote: banco + fotos
```

## Comandos úteis

```bash
C="docker compose -f docker-compose.prod.yml --env-file .env.prod"
$C ps                       # o que está rodando
$C logs -f backend          # logs da API (Ctrl+C sai)
$C logs --tail 50 tunnel    # túnel da Cloudflare (ou: caddy)
$C restart backend          # reinicia só a API
$C exec db psql -U rpgmaker # console do banco
```

## Problemas comuns

- **Erro 1033 da Cloudflare ("Argo Tunnel error"):** o túnel não está conectado.
  - O PC está ligado? O Docker Desktop está aberto?
  - Veja `$C logs tunnel`. "Provided Tunnel token is not valid" = token errado no `.env.prod`.
- **Erro 502 da Cloudflare:** o túnel está de pé, mas o app não. Veja `$C ps` e `$C logs backend`. Confira se os hostnames do A2 usam `frontend:80` e `backend:3000`, com **HTTP**, não HTTPS.
- **Login não funciona (volta para a tela de entrar):**
  - o `DOMAIN` precisa ser o domínio de verdade;
  - entre pelo endereço sem `www` (ou configure o redirecionamento do A2).
- **Fotos não aparecem:** veja se o arquivo existe em `data/uploads/...` e se o endereço salvo começa com `https://api.DOMAIN/uploads/`.
- **"Out of capacity" ao criar a VM da Oracle:**
  - tente outro "Availability domain";
  - tente com 1 OCPU / 6 GB;
  - tente em outro horário.
- **A Oracle pode desligar VMs grátis "ociosas":** passar a conta para **Pay As You Go** evita isso. O que está dentro do Always Free continua sem custo; crie um alerta de orçamento em Billing → Budgets.
- **Certificado não sai (entrada `caddy`):** confira o DNS, as portas 80/443 e `$C logs caddy`. Se o Caddy tentou muitas vezes com o DNS errado, o Let's Encrypt bloqueia por um tempo: espere 1 hora.
