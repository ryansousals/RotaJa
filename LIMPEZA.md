# Como limpar o banco local

Apaga os dados do sistema em http://localhost:3002 e deixa só 3 acessos.
O banco online (Neon, usado pelo Render) **não** é alcançado por este comando.

## Passo a passo

1. Abra o **Docker Desktop** e espere iniciar.
2. Na pasta `C:\RotaJa`, dê dois cliques em **limpar-banco.bat**.
3. O comando salva uma cópia dos dados na pasta `backups` e mostra o nome do arquivo.
4. Digite `APAGAR`, em maiúsculas, e aperte Enter. Qualquer outra resposta cancela.
5. Abra http://localhost:3002 e entre de novo.

## O que é apagado

Entregadores, empresas, usuários, pedidos e histórico, caixas, fechamentos, repasses, trocos,
vales e as taxas próprias de cada empresa.

## O que fica

Bairros, tarifas padrão, configurações do sistema e estes acessos:

| Acesso | E-mail |
| --- | --- |
| Administrador | adm@rotaja.com |
| Entregador | entregador@rotaja.com |
| Empresa | empresa@rotaja.com |

O administrador mantém a senha que já usa. Os outros dois são recriados com essa mesma senha.
O CPF, o CNPJ, a placa, o endereço e os telefones deles são fictícios: corrija nos cadastros.

Se o `adm@rotaja.com` não existir ou estiver inativo, o comando para sem apagar nada.

## Como desfazer

No PowerShell, dentro de `C:\RotaJa`, troque o nome do arquivo pela cópia desejada:

```powershell
.\limpar-banco.bat -Restaurar backups\rotaja-2026-12-15-201631.dump
```

Digite `RESTAURAR` para confirmar. Os dados atuais são trocados pelos da cópia.

As cópias têm dados de clientes e ficam só neste computador. Apague as antigas quando não
precisar mais delas.

## Para apagar só um cadastro

Não use a limpeza. Entre como administrador e exclua pela tela de Entregadores, Empresas ou
Usuários. O histórico de pedidos e caixas é mantido.

## Para mudar o que a limpeza faz

Os comandos estão em `rotinas/limpar-banco.sql`.
