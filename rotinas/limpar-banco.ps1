# Limpa ou restaura o banco LOCAL do Docker. Nunca usa o DATABASE_URL, entao nao alcanca o banco online.
param([string]$Restaurar)
$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)

function Confirm-Passo([string]$Erro) {
  if ($LASTEXITCODE -ne 0) { throw $Erro }
}

docker compose up -d --wait db cache
Confirm-Passo 'Abra o Docker Desktop e tente de novo.'

if ($Restaurar) {
  if (-not (Test-Path $Restaurar)) { throw "Copia nao encontrada: $Restaurar" }
  if ((Read-Host 'Os dados atuais serao trocados pela copia. Digite RESTAURAR para continuar') -cne 'RESTAURAR') {
    Write-Host 'Cancelado. Nada foi alterado.'; exit 0
  }
  docker compose cp $Restaurar db:/tmp/copia.dump
  Confirm-Passo 'Falha ao enviar a copia.'
  docker compose stop api
  docker compose exec -T db sh -c 'pg_restore --clean --if-exists --single-transaction -U $POSTGRES_USER -d $POSTGRES_DB /tmp/copia.dump'
  $codigo = $LASTEXITCODE
  docker compose start api
  if ($codigo -ne 0) { throw 'Falha ao restaurar. Os dados atuais foram mantidos.' }
  Write-Host 'Copia restaurada.'
  exit 0
}

New-Item -ItemType Directory -Force backups | Out-Null
$copia = 'backups/rotaja-' + (Get-Date -Format 'yyyy-MM-dd-HHmmss') + '.dump'
docker compose exec -T db sh -c 'pg_dump -Fc -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/copia.dump && pg_restore -l /tmp/copia.dump > /dev/null'
Confirm-Passo 'Falha ao criar a copia. Nada foi apagado.'
docker compose cp db:/tmp/copia.dump $copia
Confirm-Passo 'Falha ao salvar a copia. Nada foi apagado.'
Write-Host "Copia salva em $copia"

if ((Read-Host 'Digite APAGAR para zerar o banco local') -cne 'APAGAR') {
  Write-Host 'Cancelado. Nada foi apagado.'; exit 0
}
docker compose cp rotinas/limpar-banco.sql db:/tmp/limpar.sql
Confirm-Passo 'Falha ao enviar o comando. Nada foi apagado.'
docker compose exec -T db sh -c 'psql -q -v ON_ERROR_STOP=1 -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/limpar.sql'
Confirm-Passo 'Falha na limpeza. Nada foi apagado.'
Write-Host 'Pronto. Acesse http://localhost:3002'
