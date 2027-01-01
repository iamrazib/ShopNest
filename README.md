# ShopNest — E-commerce CI/CD on AWS

[![CI](https://github.com/iamrazib/ShopNest/actions/workflows/ci.yml/badge.svg)](https://github.com/iamrazib/ShopNest/actions/workflows/ci.yml) [![CD](https://github.com/iamrazib/ShopNest/actions/workflows/deploy.yml/badge.svg)](https://github.com/iamrazib/ShopNest/actions/workflows/deploy.yml)

**OSTAD DevOps — Assignment 5**

ShopNest is a containerized e-commerce demonstration application with a product catalogue, inventory management through order placement, and a REST API backed by PostgreSQL. This project demonstrates automated testing, versioned release packaging, keyless AWS authentication, continuous deployment and application rollback while preserving database transactions.

| Resource | Link |
|---|---|
| Live staging application | [http://13.234.19.118](http://13.234.19.118) |
| Frontend health | [/healthz](http://13.234.19.118/healthz) |
| Backend health | [/api/health](http://13.234.19.118/api/health) |
| Product API | [/api/products](http://13.234.19.118/api/products) |
| Pipeline history | [GitHub Actions](https://github.com/iamrazib/ShopNest/actions) |
| Pull requests | [GitHub pull requests](https://github.com/iamrazib/ShopNest/pulls) |

The live endpoint is an HTTP-only staging demonstration. Use fictional customer information. Keep the EC2 instance running until grading is complete.

## Architecture

```mermaid
flowchart TD
    DEV[Developer / feature branch] --> PR[Pull request]
    PR --> CI[CI: lint, tests, coverage, build]
    PR --> MAIN[Merge to main]
    MAIN --> CI
    CI --> ART[Versioned release artifact]
    ART -->|Successful main push CI only| CD[CD workflow]
    RB[Manual rollback workflow] --> IAM[AWS STS / GitHub OIDC role]
    CD --> IAM
    IAM --> S3[Private S3 release bucket]
    IAM --> SSM[AWS Systems Manager Run Command]
    subgraph EC2[Amazon Linux 2023 EC2]
      SCRIPT[deploy.sh: checksum, build, health checks, rollback]
      subgraph WEB[Web Docker network]
        FE[React / Nginx :80]
        API[Express :3000]
      end
      subgraph DATA[Internal data network]
        DB[PostgreSQL :5432]
      end
      VOL[(Persistent PostgreSQL volume)]
      SCRIPT --> FE
      SCRIPT --> API
      FE -->|/api| API
      API --> DB
      DB --> VOL
    end
    SSM --> SCRIPT
    S3 -->|EC2 instance role downloads archive| SCRIPT
    USER[Browser] -->|HTTP 80| FE
```

The backend belongs to both Docker networks; the database belongs only to the internal network. Neither database nor backend ports are published on the staging host. Nginx proxies API requests to the backend. The EC2 instance role is separate from the GitHub deployment role.

## Technology stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript 6, Vite 8, Nginx |
| Backend | Node.js 24, Express 5, node-postgres |
| Database | PostgreSQL 17 Alpine |
| Testing | Vitest, Testing Library, Node test runner, Supertest, ESLint |
| Automation | GitHub Actions, Node.js 22/24 CI matrix |
| Runtime | Docker, Compose, Buildx, Amazon Linux 2023 |
| Cloud | EC2, IAM, OIDC, S3, SSM, encrypted EBS |

## Repository structure

```text
ShopNest/
├── .github/workflows/
│   ├── ci.yml                 # Tests, build and release packaging
│   ├── deploy.yml             # Automatic staging deployment
│   └── rollback.yml           # Manual staging rollback
├── backend/                   # Express API, tests and Dockerfile
├── frontend/                  # React UI, tests, Dockerfile and nginx.conf
├── database/init.sql          # Schema and initial product data
├── scripts/deploy.sh          # Tested server deployment script
├── docs/screenshots/          # Development and testing evidence
├── docker-compose.dev.yml     # Local development database
├── docker-compose.yml         # Complete application stack
├── .env.example
├── .env.production.example
├── .gitignore
└── README.md
```

## 1. Run locally

Prerequisites: Git, Docker Engine or Docker Desktop, Docker Compose with `--wait` support, and a compatible Buildx plugin (the deployed combination is Compose 5.6.0 and Buildx 0.20.1). Use Bash/WSL or PowerShell as indicated. Ensure port 8080 is free.

```bash
git clone https://github.com/iamrazib/ShopNest.git
cd ShopNest
cp .env.production.example .env.production
```

PowerShell alternative: `Copy-Item .env.production.example .env.production`.

Edit `.env.production` and set `POSTGRES_PASSWORD` to a strong unique local password. Keep the other template defaults, including `FRONTEND_BIND_IP=127.0.0.1`, `FRONTEND_PORT=8080` and `CORS_ORIGIN=http://127.0.0.1:8080`. Never commit this file.

```bash
docker compose --env-file .env.production config --quiet
docker compose --env-file .env.production up -d --build --wait
docker compose --env-file .env.production ps
curl -fsS http://127.0.0.1:8080/healthz
curl -fsS http://127.0.0.1:8080/api/health
curl -fsS http://127.0.0.1:8080/api/products
```

On Windows use `curl.exe` if `curl` is a PowerShell alias. Open <http://127.0.0.1:8080>. A fresh database initializes eight products. Stop the stack with `docker compose --env-file .env.production down`; do not add `-v` unless intentionally deleting local data.

### Development and tests

Install Node.js 24 and npm. For frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run test:coverage
npm run build
cd ..
```

For a disposable backend test database, run the following in Bash from the repository root. Use a separate database, never the live database. Port 5432 must be free.

```bash
docker run -d --name shopnest-readme-test -p 127.0.0.1:5432:5432 \
  -e POSTGRES_DB=shopnest_test -e POSTGRES_USER=shopnest_user \
  -e POSTGRES_PASSWORD=disposable_ci_only postgres:17-alpine
until docker exec shopnest-readme-test pg_isready -U shopnest_user -d shopnest_test; do sleep 2; done
docker exec -i shopnest-readme-test psql -v ON_ERROR_STOP=1 -U shopnest_user -d shopnest_test < database/init.sql
docker exec shopnest-readme-test psql -U shopnest_user -d shopnest_test -c 'UPDATE products SET stock=100'
export NODE_ENV=test APP_VERSION=test DB_HOST=127.0.0.1 DB_PORT=5432
export POSTGRES_DB=shopnest_test POSTGRES_USER=shopnest_user POSTGRES_PASSWORD=disposable_ci_only
(cd backend && npm ci && npm run lint && npm run test:coverage)
docker rm -f shopnest-readme-test
unset NODE_ENV APP_VERSION DB_HOST DB_PORT POSTGRES_DB POSTGRES_USER POSTGRES_PASSWORD
```

The development Compose file is also available for a standalone local database: copy `.env.example` to `.env`, set a password, and run `docker compose -f docker-compose.dev.yml up -d --wait`. It publishes PostgreSQL only to localhost. Do not run both local database options on the same port.

## 2. Reproduce the AWS deployment

The following is a fresh-account setup guide. Use an authorized IAM administrator for IAM provisioning and an IAM operator for routine AWS CLI work, not root access keys. Enable MFA and configure a billing budget. AWS resources incur charges. The existing deployment values below are examples to replace, not resources a new developer should modify.

| Setting | Existing deployment |
|---|---|
| Region | `ap-south-1` |
| EC2 instance | `i-082653e770a92a474` |
| Release bucket | `shopnest-releases-893946677719-ap-south-1` |
| EC2 role | `ShopNest-EC2-SSM-Role` |
| GitHub role | `ShopNest-GitHub-Deploy-Role` |
| Environment | `staging` |
| Public IP | `13.234.19.118` |

### 2.1 Create the release bucket and instance role

In AWS S3, create a globally unique bucket in your region. Enable all four Block Public Access settings, versioning and default SSE-S3 encryption. Keep object ownership bucket-owner enforced. Releases are stored at `releases/<full-commit-sha>/shopnest-release.tar.gz`.

In IAM create an EC2 role named `ShopNest-EC2-SSM-Role` using the EC2 service trusted entity. Attach `AmazonSSMManagedInstanceCore`. Add the following inline policy, replacing `YOUR_BUCKET`:

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {"Effect":"Allow","Action":"s3:GetObject","Resource":"arn:aws:s3:::YOUR_BUCKET/releases/*"},
    {"Effect":"Allow","Action":"s3:ListBucket","Resource":"arn:aws:s3:::YOUR_BUCKET","Condition":{"StringLike":{"s3:prefix":"releases/*"}}}
  ]
}
```

### 2.2 Launch EC2

In the EC2 console launch Amazon Linux 2023 x86_64, `t3.small`, with an encrypted 20 GiB gp3 root volume, IMDSv2 required, and the EC2 IAM instance profile created above. Select a public subnet with internet access and assign a public IPv4 address. Create an SSH key pair and keep its private key outside Git. Configure inbound TCP 22 from your current public IPv4 `/32` only and TCP 80 from `0.0.0.0/0`. Port 443 is optional until TLS is configured. Do not open 3000 or 5432. Allow outbound HTTPS for SSM, S3 and dependency downloads (default outbound rules also work).

Connect using `ssh -i /path/to/key.pem ec2-user@YOUR_PUBLIC_IP`. Run the following on EC2:

```bash
sudo dnf update -y
sudo dnf install -y docker git jq curl-minimal tar gzip openssl util-linux
sudo systemctl enable --now docker
sudo systemctl enable --now amazon-ssm-agent
sudo usermod -aG docker ec2-user
aws --version
```

If AWS CLI is absent, install AWS CLI v2 using the official Amazon Linux instructions. If the SSM agent is absent, install the official Amazon Linux 2023 SSM agent package for your region. Reconnect after changing group membership. Docker group membership grants root-equivalent access; restrict it to trusted administrators.

Install the tested Docker plugins system-wide. The following downloads official release binaries and verifies them against the release checksum files; if an upstream filename changes, inspect the official release assets before continuing.

```bash
set -e
work=$(mktemp -d)
cd "$work"
sudo install -d -m 755 /usr/local/lib/docker/cli-plugins
curl -fL https://github.com/docker/compose/releases/download/v5.6.0/docker-compose-linux-x86_64 -o docker-compose-linux-x86_64
curl -fL https://github.com/docker/compose/releases/download/v5.6.0/checksums.txt -o compose-checksums.txt
grep -E ' \*?docker-compose-linux-x86_64$' compose-checksums.txt | sha256sum -c -
sudo install -m 755 docker-compose-linux-x86_64 /usr/local/lib/docker/cli-plugins/docker-compose
curl -fL https://github.com/docker/buildx/releases/download/v0.20.1/buildx-v0.20.1.linux-amd64 -o buildx-v0.20.1.linux-amd64
curl -fL https://github.com/docker/buildx/releases/download/v0.20.1/checksums.txt -o buildx-checksums.txt
grep -E ' \*?buildx-v0\.20\.1\.linux-amd64$' buildx-checksums.txt | sha256sum -c -
sudo install -m 755 buildx-v0.20.1.linux-amd64 /usr/local/lib/docker/cli-plugins/docker-buildx
cd ~
rm -rf "$work"
sudo docker compose version
sudo docker buildx version
```

If Compose's release uses a per-binary `.sha256` asset rather than `checksums.txt`, download that official asset and verify the binary with `sha256sum -c` before installation. The exact release asset naming has not been independently retested in this guide.

For a fresh small instance with no existing `/swapfile`, optionally configure 2 GiB swap to reduce build memory pressure:

```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
echo '/swapfile none swap sw 0 0' | sudo tee -a /etc/fstab
echo 'vm.swappiness=10' | sudo tee /etc/sysctl.d/99-shopnest-swap.conf
sudo sysctl -p /etc/sysctl.d/99-shopnest-swap.conf
```

Do not repeat swap creation on an existing active swap file. Confirm the instance appears Online in Systems Manager Fleet Manager / Managed nodes.

### 2.3 Prepare the server and install the deployment script

On EC2:

```bash
sudo install -d -m 755 /opt/shopnest /opt/shopnest/bin /opt/shopnest/releases
sudo install -d -m 700 /opt/shopnest/shared /opt/shopnest/shared/backups
sudo install -d -m 750 /opt/shopnest/logs
```

On your workstation clone your own fork. Edit `scripts/deploy.sh` to replace the existing `S3_BUCKET` and `AWS_REGION` constants. Edit `.github/workflows/deploy.yml` and `.github/workflows/rollback.yml` to replace the existing AWS region, instance ID, role ARN, bucket (CD only) and application URL wherever present. Update the README live links for your own deployment. Preserve full SHA validation and LF line endings.

Copy the customized script to EC2 from your workstation:

```bash
scp -i /path/to/key.pem scripts/deploy.sh ec2-user@YOUR_PUBLIC_IP:~/shopnest-deploy.sh
```

On EC2:

```bash
bash -n ~/shopnest-deploy.sh
sudo install -o root -g root -m 750 ~/shopnest-deploy.sh /opt/shopnest/bin/deploy.sh
rm ~/shopnest-deploy.sh
```

Create the server environment once, replacing `YOUR_PUBLIC_IP` before running. Do not overwrite an existing database password.

```bash
sudo bash -c 'set -e; umask 077; f=/opt/shopnest/shared/.env.production; test ! -e "$f"; p=$(openssl rand -hex 32); cat > "$f" <<ENV
APP_VERSION=initial
BACKEND_IMAGE=shopnest-backend:initial
FRONTEND_IMAGE=shopnest-frontend:initial
POSTGRES_DB=shopnest
POSTGRES_USER=shopnest_user
POSTGRES_PASSWORD=$p
FRONTEND_BIND_IP=0.0.0.0
FRONTEND_PORT=80
CORS_ORIGIN=http://YOUR_PUBLIC_IP
ENV'
sudo stat -c '%a %U:%G %n' /opt/shopnest/shared/.env.production
```

Expected mode: `600 root:root`. The script supplies the release-specific image tags and application version at deployment time. The Git copy is a reproducibility reference; changes to it require a deliberate server installation step.

### 2.4 Configure GitHub OIDC and deployment role

In IAM, create an OpenID Connect identity provider with URL `https://token.actions.githubusercontent.com` and audience `sts.amazonaws.com`. Reuse an existing provider if present. Create a web identity role named `ShopNest-GitHub-Deploy-Role` and configure this trust policy, replacing account ID and the subject with the exact claim issued for your repository's `staging` environment:

```json
{
  "Version":"2012-10-17",
  "Statement":[{
    "Effect":"Allow",
    "Principal":{"Federated":"arn:aws:iam::YOUR_ACCOUNT_ID:oidc-provider/token.actions.githubusercontent.com"},
    "Action":"sts:AssumeRoleWithWebIdentity",
    "Condition":{"StringEquals":{
      "token.actions.githubusercontent.com:aud":"sts.amazonaws.com",
      "token.actions.githubusercontent.com:sub":"YOUR_EXACT_STAGING_SUBJECT"
    }}
  }]
}
```

The original repository issued `repo:iamrazib@120094888/ShopNest@1512305901:environment:staging`. Other repositories may issue `repo:OWNER/REPO:environment:staging` or a subject containing immutable IDs. Verify the actual claim rather than assuming a format. Do not broaden the trust policy to a wildcard to fix authentication.

To discover the claim, temporarily create `.github/workflows/oidc-diagnostic.yml` on main with CD disabled, run it manually, inspect only the selected claims, then remove the temporary definition (retain the run history):

```yaml
name: OIDC diagnostic
on: workflow_dispatch
permissions:
  id-token: write
  contents: read
jobs:
  claims:
    runs-on: ubuntu-latest
    environment: staging
    steps:
      - shell: bash
        run: |
          python3 - <<'PY'
          import os, urllib.request, json, base64
          url = os.environ['ACTIONS_ID_TOKEN_REQUEST_URL'] + '&audience=sts.amazonaws.com'
          req = urllib.request.Request(url, headers={'Authorization':'Bearer '+os.environ['ACTIONS_ID_TOKEN_REQUEST_TOKEN']})
          token = json.load(urllib.request.urlopen(req))['value']
          payload = token.split('.')[1]
          claims = json.loads(base64.urlsafe_b64decode(payload+'='*(-len(payload)%4)))
          print(json.dumps({k:claims.get(k) for k in ('iss','aud','sub','repository','ref','environment')}, indent=2))
          PY
```

Attach the following permissions policy to the GitHub role. Replace `YOUR_BUCKET`, `YOUR_REGION`, `YOUR_ACCOUNT_ID` and `YOUR_INSTANCE_ID` throughout.

```json
{
  "Version":"2012-10-17",
  "Statement":[
    {"Effect":"Allow","Action":["s3:PutObject","s3:GetObject","s3:AbortMultipartUpload","s3:ListMultipartUploadParts"],"Resource":"arn:aws:s3:::YOUR_BUCKET/releases/*"},
    {"Effect":"Allow","Action":"s3:ListBucket","Resource":"arn:aws:s3:::YOUR_BUCKET","Condition":{"StringLike":{"s3:prefix":"releases/*"}}},
    {"Effect":"Allow","Action":"ssm:SendCommand","Resource":["arn:aws:ssm:YOUR_REGION::document/AWS-RunShellScript","arn:aws:ec2:YOUR_REGION:YOUR_ACCOUNT_ID:instance/YOUR_INSTANCE_ID"]},
    {"Effect":"Allow","Action":["ssm:GetCommandInvocation","ssm:ListCommandInvocations","ssm:ListCommands","ec2:DescribeInstances"],"Resource":"*"}
  ]
}
```

SSM Run Command executes as root on the designated instance. This is instance-scoped but not restricted to a single script; protect main and the staging environment accordingly.

### 2.5 Configure GitHub and deploy

In repository Settings → Environments create `staging`, choose selected deployment branches/tags, and allow only `main`. In Settings → Secrets and variables → Actions → Variables set:

| Variable | Initial value | After validation |
|---|---|---|
| `SHOPNEST_CD_ENABLED` | `false` | `true` |
| `SHOPNEST_ROLLBACK_ENABLED` | `false` | `true` |
| `SHOPNEST_PRODUCTION_ENABLED` | `false` | `false` |

The production flag is retained as a disabled setting; the current workflows implement staging only. No permanent AWS access keys or SSH private keys are required in GitHub Secrets. The workflows use GitHub's built-in token and OIDC-issued temporary AWS credentials.

Commit the customized files on a branch, push and open a pull request into main. Wait for CI and merge. Verify the initial CI succeeds with CD disabled. Enable CD, then merge another small legitimate change (or, during initial bootstrap, push an empty commit to main if branch rules allow). The successful main push CI triggers CD automatically. Verify the Actions logs and on EC2:

```bash
sudo /opt/shopnest/bin/deploy.sh status
curl -fsS http://127.0.0.1/healthz
curl -fsS http://127.0.0.1/api/health | jq .
curl -fsS http://127.0.0.1/api/products | jq '.count'
```

Expected: three healthy containers, matching deployed SHA, database connected, and eight products on a fresh database. Enable rollback after at least two successful releases are retained.

## 3. CI/CD pipeline

### Continuous integration — `ci.yml`

CI runs on pushes to main, pull requests targeting main, and manual dispatch. Frontend and backend jobs run independently on Node.js 22 and 24. Frontend runs clean dependency installation, lint, coverage tests and build. Backend uses an isolated PostgreSQL 17 service, initializes the schema, resets test stock to 100 and runs lint and coverage tests. The backend coverage command enforces 80% lines, 70% branches and 80% functions. The cleanup check requires eight products with stock 100 and no residual orders or order items.

After both jobs pass, `package-release` archives tracked application files, excludes private configuration, records the full commit SHA in `BUILD_COMMIT`, includes the frontend build output and uploads `shopnest-release` (14-day retention). The frontend-only build artifact has seven-day retention. The deployment builds Docker images on EC2 from the packaged source; it does not pull prebuilt application images from a registry.

### Continuous deployment — `deploy.yml`

CD is triggered by completed CI on main. The deployment job requires a successful CI run from a push to main in the same repository and the CD variable enabled. Pull request CI does not deploy.

1. Download the release artifact from the triggering CI run and validate its commit identity.
2. Assume the AWS deployment role through OIDC.
3. Package the artifact, calculate SHA256 and upload to the private S3 release prefix (reuse an existing archive for the same SHA).
4. Invoke the EC2 deployment script through SSM and poll for its result.
5. On EC2, download and verify the archive, validate its contents, build version-tagged images and start the Compose stack.
6. Check frontend health, backend health, database connectivity, exact application version, product API response and running image tags.
7. Update current/previous release pointers only after successful activation; attempt restoration of the previous release if activation fails.

The server uses a deployment lock and the workflows share a concurrency group to prevent simultaneous deployment and rollback. The persistent volume is independent of the release directory.

## 4. Rollback and database persistence

Open Actions → **Roll back release** → Run workflow. Select main and enter a retained full 40-character Git SHA. The rollback variable must be enabled. The script validates the target and checks both retained images before activation. It runs the same health checks and updates release pointers after success. No database volume is deleted or restored during application rollback.

```bash
sudo /opt/shopnest/bin/deploy.sh status
sudo docker image ls
sudo docker volume ls
sudo docker exec shopnest-prod-db psql -U shopnest_user -d shopnest \
  -c 'SELECT COUNT(*) AS total_products, SUM(stock) AS total_stock FROM products;'
sudo docker exec shopnest-prod-db psql -U shopnest_user -d shopnest \
  -c 'SELECT id, customer_name, total_amount, status FROM orders ORDER BY id;'
```

Create a protected database backup before risky changes:

```bash
sudo bash -c 'umask 077; docker exec shopnest-prod-db pg_dump -U shopnest_user -d shopnest > /opt/shopnest/shared/backups/backup-$(date -u +%Y%m%d-%H%M%S).sql'
```

### Verified deployment history (1 January 2027)

| Event | Commit | Result |
|---|---|---|
| Release A | `ed17e6ec707204fcdc6d4d07ec379f5b4be7ada1` | Deployed; initial SQL permission issue repaired |
| Release B | `941c2b78076086c3551775bdc2db811f73253e3a` | Deployed successfully |
| Manual rollback | Release A | Successful; test order retained |
| Release C | `6dec60f4d2c897ea0aed1b06bbd18691613feeb6` | All three containers healthy |

| Metric | Initial A | After test order on B | After rollback to A | After C |
|---|---:|---:|---:|---:|
| Products | 8 | 8 | 8 | 8 |
| Total stock | 275 | 274 | 274 | 274 |
| Orders | 0 | 1 | 1 | 1 |
| Test order amount | — | 2500.00 | 2500.00 | 2500.00 |

The test order remained pending with ID 1. The same named volume `shopnest-production_postgres_data` was retained. These are historical test results; subsequent users may change the live inventory. Rollback is application-only and does not reverse schema migrations or customer transactions.

## 5. Branching and repository quality

Use short-lived feature or fix branches, meaningful commits and pull requests targeting main. Review CI before merging. For example:

```bash
git switch main
git pull --ff-only origin main
git switch -c feature/example-change
# Edit the relevant files and run tests.
git add path/to/changed-file
git commit -m "Describe the specific improvement"
git push -u origin feature/example-change
```

Open a pull request on GitHub, review the diff and CI checks, then merge. Configure main branch protection to require pull requests and passing CI checks where repository permissions and plan support it. Earlier infrastructure bootstrap used direct commits; the documentation branch is intended to demonstrate the PR workflow. See the [actual pull request history](https://github.com/iamrazib/ShopNest/pulls?q=is%3Apr) for evidence.

The repository ignores environment secrets, private keys, dependencies, generated output and logs. Shell scripts use LF line endings and the deployment script is tracked as executable. Keep all historical Actions runs, including failed runs and retired diagnostic workflows.

## 6. Execution evidence and troubleshooting

[Complete Actions history](https://github.com/iamrazib/ShopNest/actions) · [CI runs](https://github.com/iamrazib/ShopNest/actions/workflows/ci.yml) · [CD runs](https://github.com/iamrazib/ShopNest/actions/workflows/deploy.yml) · [Rollback runs](https://github.com/iamrazib/ShopNest/actions/workflows/rollback.yml)

### Existing application and test screenshots

![ShopNest homepage](docs/screenshots/11-shopnest-homepage.png)

![Backend automated tests](docs/screenshots/17-backend-automated-tests.png)

![Frontend build verification](docs/screenshots/25-frontend-build-verification.png)

### Successful and failed pipeline screenshots

<!-- Add genuine screenshots to docs/screenshots/cicd/ and remove the comment markers around the corresponding Markdown image lines before submission. Do not fabricate evidence. -->
<!-- ![Successful CI](docs/screenshots/cicd/02-ci-success.png) -->
<!-- ![Successful CD](docs/screenshots/cicd/06-cd-success.png) -->
<!-- ![Successful rollback](docs/screenshots/cicd/07-rollback-success.png) -->
<!-- ![Failed OIDC authentication](docs/screenshots/cicd/08-oidc-failure.png) -->
<!-- ![Failed CD due to Buildx](docs/screenshots/cicd/09-buildx-failure.png) -->
<!-- ![Database persistence](docs/screenshots/cicd/11-database-persistence.png) -->

| Observed problem | Cause | Resolution |
|---|---|---|
| OIDC workflow failed: `Not authorized to perform sts:AssumeRoleWithWebIdentity` | Trust subject did not match the issued immutable repository identity | Inspected selected claims and configured exact subject and audience |
| CD failed: `compose build requires buildx 0.17.0 or later` | Installed Buildx 0.12.2 was too old | Installed verified Buildx 0.20.1 system-wide and reran CD |
| Products API returned HTTP 500 after first deployment | PostgreSQL could not read initialization SQL; database had no tables | Changed init SQL to mode 644, backed up database, applied schema in a single transaction after confirming it was empty |
| Initial health checks missed missing tables | Database connection alone was insufficient | Added product API and exact release/image checks |

The first two were failed Actions runs; the third was an application failure after a successful workflow. Historical failures are retained as evidence of troubleshooting. Never rerun initialization SQL blindly against an existing populated database: the seed inserts are not idempotent.

## 7. Security, operations and limitations

- GitHub uses OIDC rather than stored AWS keys; EC2 downloads releases using its instance role. The S3 bucket is private, versioned and encrypted.
- SSH is restricted to the administrator's IP; only the frontend is published. IMDSv2 and encrypted EBS are enabled. Server secrets are root-owned mode 600, and backup directory mode 700.
- The release checksum detects archive corruption or mismatch; it is not a digital signature against a compromised deployment principal.
- This is a single-instance staging system, not a highly available production service. Deployments can briefly interrupt service. HTTPS, stable DNS/IP, off-instance backups, automated release cleanup, and forced failure-recovery testing are future improvements.
- The server script has automatic recovery logic, but only manual rollback has been demonstrated. The README's fresh-account procedure has not been independently executed end-to-end on a second account.
- Keep EC2 running until grading ends; monitor AWS charges, disk space and application health. Stopping and restarting an instance with an automatically assigned public IP can change its address. Do not delete release images, the database volume or Actions history during grading.

## Conclusion

ShopNest demonstrates a working CI/CD pipeline from source changes through automated tests, release packaging, OIDC authentication, private S3 storage and SSM-driven deployment. Three releases and a manual rollback were verified, including preservation of a test order and inventory state. The repository retains the deployment script and historical execution evidence to support maintenance and reproducibility.
