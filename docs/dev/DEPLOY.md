# Produção numa máquina só (Oracle Cloud Always Free)

Tudo roda numa VM gratuita da Oracle: site, API, banco, fotos e backup. Assim, site, API e banco ficam na mesma máquina e a ida e volta entre a API e o banco (Supabase), que deixava as sessões lentas, acaba.

```
Internet ──► Caddy (HTTPS automático, portas 80/443)
               ├── rpgmaker.net.br       → frontend (nginx)
               ├── www.rpgmaker.net.br   → redireciona para rpgmaker.net.br
               └── api.rpgmaker.net.br   → backend (NestJS + WebSocket da mesa)
                                              └── db (Postgres 16, sem porta aberta)
data/uploads  → fotos e mapas (em disco)
data/backups  → backup diário do banco (guarda 14 dias)
```

Arquivos: `docker-compose.prod.yml`, `deploy/Caddyfile`, `.env.prod.example` e os scripts de `deploy/`.

> **Só faça isso quando decidir lançar.** Até lá, a produção antiga (Vercel + Supabase) continua como está.

---

## 1. Conta na Oracle Cloud

1. Crie a conta em <https://www.oracle.com/cloud/free/>. Ela pede um **cartão** só para verificar a identidade. O plano Always Free não cobra nada.
2. **Região principal (home region):** escolha **Brazil East (São Paulo)** ou **Brazil Southeast (Vinhedo)**. **Ela não pode ser trocada depois**, e as máquinas gratuitas ARM só existem nela.

## 2. Criar a máquina (VM)

Menu ☰ → **Compute → Instances → Create instance**:

| Campo | Valor |
|---|---|
| Name | `rpgmaker` |
| Image | **Canonical Ubuntu 24.04** (a versão normal, não a "Minimal") |
| Shape | **Ampere → VM.Standard.A1.Flex**, **2 OCPU e 12 GB** de memória (o grátis vai até 4 OCPU / 24 GB) |
| Networking | "Create new virtual cloud network" e **"Assign a public IPv4 address"** marcado |
| SSH keys | "Generate a key pair for me" → **baixe a chave privada** (guarde bem; sem ela não dá para entrar) |
| Boot volume | o padrão (~47 GB) basta; o grátis vai até 200 GB |

Clique em **Create**. Se aparecer **"Out of capacity"**, veja a seção [Problemas comuns](#problemas-comuns).

Anote o **Public IP address** da instância. Ele não muda enquanto a máquina existir. Se quiser garantir que ele nunca mude, reserve o IP: Networking → IP management → Reserved public IPs.

## 3. Abrir as portas 80 e 443 na rede da Oracle

Na página da instância: **Primary VNIC → Subnet → Security Lists → Default Security List → Add Ingress Rules**. Adicione três regras, todas com **Source CIDR `0.0.0.0/0`**:

| IP Protocol | Destination Port Range | Para quê |
|---|---|---|
| TCP | 80 | HTTP (o Caddy redireciona para HTTPS e valida o certificado) |
| TCP | 443 | HTTPS (site e API) |
| UDP | 443 | HTTP/3 (opcional, deixa mais rápido) |

A porta 22 (SSH) já vem liberada. Não abra a porta do banco (5432).

## 4. DNS do domínio

No painel onde o domínio `rpgmaker.net.br` está registrado (Registro.br ou outro), crie **três registros A** apontando para o IP da VM:

| Nome | Tipo | Valor |
|---|---|---|
| `@` (o próprio `rpgmaker.net.br`) | A | IP da VM |
| `www` | A | IP da VM |
| `api` | A | IP da VM |

Tire os registros antigos da Vercel e do backend antigo para esses nomes. Se o DNS estiver na Cloudflare, deixe os três com a **nuvem cinza (DNS only)**: o próprio Caddy emite o certificado.

Para conferir: `nslookup api.rpgmaker.net.br` precisa responder com o IP da VM. Isso pode levar de alguns minutos a algumas horas.

## 5. Entrar na máquina e prepará-la

No seu PC (PowerShell ou Git Bash), na pasta onde salvou a chave:

```bash
ssh -i ssh-key-rpgmaker.key ubuntu@IP_DA_VM
```

Já dentro da VM:

```bash
git clone https://github.com/matheusn3silva/rpgmaker.git
cd rpgmaker
bash deploy/setup-vm.sh      # Docker, firewall da VM (80/443), atualizações de segurança automáticas
exit                         # saia e entre de novo para o grupo "docker" valer
```

## 6. Configurar o `.env.prod`

```bash
ssh -i ssh-key-rpgmaker.key ubuntu@IP_DA_VM
cd rpgmaker
cp .env.prod.example .env.prod
openssl rand -hex 24         # copie para POSTGRES_PASSWORD
openssl rand -hex 32         # copie para JWT_SECRET
nano .env.prod               # preencha; Ctrl+O salva, Ctrl+X sai
```

| Variável | O que pôr |
|---|---|
| `DOMAIN` | `rpgmaker.net.br` (sem `https://`) |
| `ACME_EMAIL` | seu e-mail (o Let's Encrypt avisa se um certificado der problema) |
| `POSTGRES_PASSWORD` | a senha gerada acima |
| `JWT_SECRET` | o segredo gerado acima. Com um segredo novo, todo mundo precisa entrar de novo uma vez |
| `RESEND_API_KEY` / `EMAIL_FROM` | os mesmos da produção atual |
| `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` | os mesmos da produção atual (ou vazio para desligar o login com Google) |

O `.env.prod` fica **só na VM**. Nunca o commite (ele já está no `.gitignore`).

## 7. Subir o app

Escolha **um** dos caminhos.

### 7a. Trazendo os dados da produção antiga (Supabase)

Copia o banco (contas, fichas, mesas, sistemas…) e as fotos e troca os endereços das fotos para o disco novo. Rode **uma vez**, com o banco novo ainda vazio:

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

No fim, ele mostra quantos erros houve na restauração (o esperado é 0) e quantas fotos copiou. Se alguma foto falhar, o endereço antigo é mantido. Para tentar de novo só as fotos:

```bash
ONLY_PHOTOS=1 SUPABASE_URL='https://SEU-PROJETO.supabase.co' bash deploy/import-supabase.sh
```

Quando estiver tudo certo, apague a cópia: `rm -rf data/import` (ela tem dados pessoais).

### 7b. Começando do zero

```bash
bash deploy/update.sh
```

O backend cria as tabelas e o seed coloca os arquétipos, as perícias e o sistema oficial.

### Conferir

```bash
docker compose -f docker-compose.prod.yml --env-file .env.prod ps     # tudo "running"
```

Abra `https://rpgmaker.net.br`, entre, abra uma ficha e uma mesa (o selo **Ao vivo** precisa aparecer). Na primeira vez, o certificado HTTPS pode levar até 1 minuto.

## 8. Ajustes fora da VM

1. **Google Cloud Console** → APIs e serviços → Credenciais → o cliente OAuth. Em "URIs de redirecionamento autorizados", confira se está `https://api.rpgmaker.net.br/auth/google/callback`.
2. **Resend:** o domínio do `EMAIL_FROM` continua verificado. Nada muda.
3. Depois de testar com calma: **desligue o projeto na Vercel e o backend antigo**. Pause o Supabase só depois de conferir que as fotos e os dados vieram todos. Ele pode servir de cópia por um tempo.

---

## Atualizar para uma versão nova

Quando a `develop` for para a `main`:

```bash
ssh -i ssh-key-rpgmaker.key ubuntu@IP_DA_VM
cd rpgmaker && bash deploy/update.sh
```

O script baixa a `main`, reconstrói as imagens e sobe tudo. As migrations rodam sozinhas e o app fica fora do ar por alguns segundos. Faça isso fora do horário das sessões.

## Backups

- Todo dia o serviço `backup` grava `data/backups/rpgmaker-AAAA-MM-DD.sql.gz` e apaga os com mais de 14 dias.
- **Guarde cópias fora da VM** de vez em quando: se a máquina sumir, os backups somem com ela. No seu PC:

  ```bash
  scp -i ssh-key-rpgmaker.key -r ubuntu@IP_DA_VM:rpgmaker/data/backups ./backups-rpgmaker
  scp -i ssh-key-rpgmaker.key -r ubuntu@IP_DA_VM:rpgmaker/data/uploads ./uploads-rpgmaker
  ```

### Restaurar um backup

Isto **apaga o banco atual** e põe o do backup no lugar:

```bash
cd rpgmaker
C="docker compose -f docker-compose.prod.yml --env-file .env.prod"
$C stop backend backup
$C exec -T db dropdb -U rpgmaker rpgmaker
$C exec -T db createdb -U rpgmaker rpgmaker
gunzip -c data/backups/rpgmaker-AAAA-MM-DD.sql.gz | $C exec -T db psql -q -U rpgmaker -d rpgmaker
$C up -d
```

Os comandos acima usam `rpgmaker` como usuário e nome do banco. Se mudou `POSTGRES_USER` ou `POSTGRES_DB` no `.env.prod`, troque nos comandos.

## Comandos úteis

```bash
C="docker compose -f docker-compose.prod.yml --env-file .env.prod"
$C ps                       # o que está rodando
$C logs -f backend          # logs da API (Ctrl+C sai)
$C logs --tail 100 caddy    # certificados HTTPS e acessos
$C restart backend          # reinicia só a API
$C exec db psql -U rpgmaker # console do banco
df -h && free -h            # disco e memória da VM
```

## Problemas comuns

- **"Out of capacity" ao criar a VM:** falta máquina ARM livre na região naquele momento.
  - Tente outro "Availability domain", se houver.
  - Tente com **1 OCPU / 6 GB** (dá para aumentar depois, em Edit → Shape).
  - Tente de novo em outro horário.
  - Passar a conta para **Pay As You Go** (veja abaixo) costuma resolver na hora.
- **A Oracle pode desligar VMs grátis "ociosas"** (uso muito baixo de CPU, rede e memória durante 7 dias). Para evitar isso, mude a conta para **Pay As You Go** (Billing → Upgrade). O que está dentro do Always Free continua sem custo, e só o que passar dele é cobrado. Para não ter surpresa, crie um **Budget** com alerta de R$ 1 em Billing → Budgets.
- **O site não abre / certificado não sai:**
  - confira o DNS (seção 4);
  - confira as regras da Security List (seção 3);
  - veja `$C logs caddy`.
  - Se o Caddy tentou muitas vezes com o DNS errado, o Let's Encrypt pode bloquear por um tempo: espere 1 hora.
- **Login não funciona (volta para a tela de entrar):** o `DOMAIN` precisa ser o domínio de verdade. O cookie de sessão vale para `.DOMAIN`, compartilhado entre o site e a API.
- **Fotos não aparecem:** veja se o arquivo existe em `data/uploads/...` e se o endereço salvo começa com `https://api.DOMAIN/uploads/`.
