# Regras de negócio do RotaJá

Referência das regras que o código implementa. Valores e períodos usam o horário de America/Fortaleza.

## Perfis e acesso

Empresa e entregador são cadastrados junto com o usuário em uma transação. O menu Ajuda explica o ciclo. Somente a loja abre chamadas, usando seu próprio acesso. Não há auto-cadastro público.

Na tela de acesso, escolha **Central**, **Empresa** ou **Entregador**. A API valida se o perfil corresponde à opção escolhida; escolher Central não concede privilégios.

No topo do painel do administrador, **Desligar empresas / Ligar empresas** controla o acesso de todas as lojas. É uma pausa geral persistida no banco, sem alterar os estados individuais das empresas. Ao desligar, lojas conectadas são avisadas e desconectadas; novas entradas e requisições ficam bloqueadas. Administradores, operadores e entregadores continuam trabalhando. Ao religar, empresas individualmente inativas ou excluídas permanecem bloqueadas.

Em Empresas, o ícone de lixeira abre **Excluir empresa** com confirmação. A exclusão é lógica: remove a loja da listagem operacional, desativa seu usuário e preserva pedidos, valores pendentes e repasses. CPF/CNPJ e e-mail ficam reservados ao histórico; não é possível reativar a empresa excluída pelo botão comum de ativação. Quitações históricas continuam disponíveis à administração.

Erros de cadastro agora diferenciam e-mail duplicado, CPF/CNPJ duplicado, vínculo de usuário, registro ausente e conflito concorrente. Um cadastro de empresa malsucedido não deixa usuário órfão. Os campos preenchidos permanecem no formulário para correção.

Sair (menu lateral) revoga a sessão no Redis, remove o cookie HttpOnly e desconecta os canais de tempo real. Não há token salvo no navegador.

## Fluxo das entregas

Novos chamados entram como PRONTO. O despacho exige entregador ativo com abertura de caixa vigente (id_cx nulo), inclusive em turnos que atravessam a meia-noite. Após atribuir: Aceitar → A recolher; Recolhido → Enviando; Finalizar Entrega → Concluído. Corridas com retorno são finalizadas após completar também o retorno, na mesma ação. Estados intermediários antigos continuam legíveis, mas não são novas etapas.

GET /entregadores?caixa_aberto=true alimenta as seleções de despacho e repasse. Consultas financeiras mantêm os registros históricos. DELETE /entregadores/:id é exclusivo do administrador: bloqueia caixa aberto, caixa não quitado, corrida ativa e corrida concluída sem acerto. A exclusão é lógica: preserva CPF, e-mail, pedidos e finanças; desativa o acesso e desconecta a sessão. Não permite reativação pelo cadastro de usuários.

Com Retorno? inicia desligado. Ao ligar, taxa e ganho são multiplicados por dois. A taxa da loja prevalece sobre a taxa base. Os campos antigos vlr_tx_ret/vlr_ganho_ret permanecem para compatibilidade histórica, mas não determinam mais o cálculo de novos chamados.

## Taxas por loja e cobrança

Em **Empresas → Taxas por bairro**, o administrador escolhe o bairro e salva a taxa de entrega exclusiva da loja; com retorno, o sistema dobra essa taxa. Todos os bairros ativos continuam disponíveis para todas as lojas. Sem personalização, vale a taxa padrão do bairro. Alterar o padrão afeta somente próximas chamadas de lojas sem personalização; alterar uma tarifa da loja não modifica pedidos existentes. O ganho do entregador segue a comissão do cadastro dele (veja abaixo).

## Comissão por porcentagem

No cadastro da empresa e do entregador há o campo **Comissão da central (%)**. Depois de cadastrado, somente o administrador altera a porcentagem.

- **Entregador:** repasse = taxa de entrega − porcentagem. Exemplo: taxa R$ 10 e comissão 20% resultam em R$ 8. O valor é gravado quando a entrega é atribuída. Entregador sem porcentagem (cadastros antigos) continua com o ganho definido no bairro.
- **Empresa:** repasse = dinheiro recebido − taxas de entrega − porcentagem sobre o dinheiro recebido. Exemplo: R$ 100 recebidos, taxa R$ 10 e comissão 10% resultam em R$ 80. O valor é gravado na conclusão. Cadastros antigos começam com 0%.
- Mudar a porcentagem vale para as próximas entregas e não altera as já calculadas.

Na abertura, somente a loja autenticada pode criar o pedido. **Pago** mostra a taxa, sem campo de valor. **A receber** solicita forma de pagamento e o total a recolher, incluindo a taxa; a taxa aparece separada para conferência. Exemplo: total R$ 100 e taxa R$ 7 resultam em cobrança de R$ 100 e produto calculado de R$ 93. A forma prevista é confirmada pelo entregador na conclusão.

A_RECEBER recebe o total a recolher, já incluindo a taxa (sem somá-la novamente), e a forma de pagamento prevista. PAGO não solicita valor de produtos ou cobrança: mostra somente a taxa. O ganho do entregador é configurável separadamente; nos novos bairros oficiais, começa igual à taxa base. Na conclusão, a forma de recebimento distingue dinheiro em custódia de pagamento direto à loja.

**Caixa = dinheiro recebido − ganhos de frete.** R$ 1.000 − R$ 70 = R$ 930 para o ADM. Saldo negativo indica crédito do entregador. Repasse à loja desconta os fretes e a comissão do período e considera dinheiro recebido pela central. Quitação é conferência contábil, sem transferência bancária.

## Portal das empresas

O portal fica em **/empresa** (localmente, http://localhost:3002/empresa). A administração cria a loja e seu acesso em **Empresas → Cadastrar empresa**, informando e-mail e senha inicial. A empresa entra com essas credenciais e é encaminhada ao seu resumo. Não há auto-cadastro público.

O portal reúne:
- Resumo de chamadas abertas no período, chamadas ativas e total histórico.
- Taxas das entregas concluídas no período, recebimentos em dinheiro e pagamentos diretos à loja.
- Saldo atual a receber da administração (ou a pagar), incluindo corridas ainda sem fechamento e fechamentos pendentes, sem duplicar valores.
- Repasses recebidos pela data de quitação, histórico de acertos e referências de comprovantes em Financeiro.
- Nova chamada, acompanhamento e histórico das entregas, exportação do resumo em CSV.
- Consulta das tarifas da própria loja e dos dados cadastrais. Somente o administrador altera taxas, inclusive pela API.

O período é interpretado em America/Fortaleza. Chamadas são contadas por abertura; gastos de frete por conclusão; repasses recebidos por quitação. O saldo atual considera todo o histórico e não muda ao filtrar o período. PIX/cartão direto à loja não entram como dinheiro a repassar. Acertos negativos representam dívida da loja com a central. A quitação registra conferência e não realiza transferência bancária.

## Relatórios

No menu **Relatórios**, escolha chamadas, repasse de empresas ou repasse de entregadores. Defina o período em horário de Fortaleza e clique em **Gerar relatório**. O CSV e a impressão/PDF usam o resultado gerado; alterar filtros exige gerar novamente. A impressão usa folha A3 horizontal para acomodar todas as colunas. Consultas acima de 10.000 chamadas pedem um intervalo menor, sem exportar resultados truncados.

**Fazer Repasse** consulta entregas ainda não quitadas; **Não Fazer Repasse** consulta as já quitadas. Esses filtros não executam pagamentos. A quitação continua sendo uma conferência manual com referência do comprovante no Financeiro/Caixa.

- O RotaJá registra chamadas, com um número único compartilhado entre pedido e chamada. Não há catálogo de pedidos separado.
- Comissão de chamadas = taxa comercial registrada − ganho registrado do entregador. O percentual exibido é o do cadastro do entregador; sem porcentagem no cadastro, é a proporção dessa diferença sobre as taxas do período.
- Taxa de serviço é zero: não é cobrada atualmente. **Repasse total do entregador = taxas − comissão + saldo de vales pendentes** (vale e falta de caixa são negativos; crédito é positivo). Entram todos os vales sem baixa lançados até o fim do período, mesmo de semanas anteriores. Depois de pagar o repasse, dê baixa nos vales para não contar de novo. Com filtro de empresa, os vales não entram. Chamadas devolvidas não têm lançamento no modelo atual e aparecem como **— (não disponível)**, não como movimentações inventadas. Retorno contratado não equivale a devolução.
- Saldo da empresa = dinheiro recebido em custódia − taxas de entrega − comissão da empresa. PIX, cartão e pagamento online vão diretamente para a loja. Nunca somar esses valores novamente ao repasse.
- Relatórios de chamadas filtram a data de criação; repasses usam a conclusão. Pedidos não concluídos não produzem saldo financeiro.

## Caixa diário

Em **Caixa diário**, abra o caixa com entregador, início, valor inicial e observações. Só é permitida uma abertura em andamento por entregador. Não é permitido abrir antes do último fechamento. Caixas abertos aparecem mesmo fora do filtro de datas.

Ao fechar, confira sistema versus informado para dinheiro, cartão, Pix e online. A prévia fixa o fim do período; entregas concluídas depois desse instante ficam para o próximo fechamento. O próximo período pode começar exatamente no fim do anterior para não deixar intervalos descobertos. Aberturas iniciadas à meia-noite incluem as entregas concluídas desde esse horário.

**Total no sistema = troco (valor da abertura + trocos entregues) + tudo que os clientes pagaram em dinheiro e cartão, sem descontar ganhos de entrega. Esperado = total no sistema − fechamento parcial. Diferença = informado − esperado.** Informado = dinheiro + cartão + vales. Parcial significa retirada já conferida. Diferenças exigem observação. Pix e online de registros antigos contam como cartão.

Salvar cria um fechamento pendente com cópia imutável dos valores, observações, autor e data. A operação valida a quitação com comprovante. Fechamentos antigos continuam disponíveis, identificados como sem conferência detalhada. O índice parcial no PostgreSQL impede duas aberturas simultâneas mesmo sob concorrência.

A aba inicial é **Abertura de Caixa**. As oito abas são Abertura de Caixa, Fech. Pendentes, Fech. Concluídos, Fech. Geral, Fech. Geral Concluído, Registro de Troco, Histórico de Vales e Histórico de Abertura. Valor, bag, maquininha e observações da abertura podem ser editados pela operação enquanto o caixa está aberto. Operação acessa todas; entregador acessa apenas seus próprios caixas, sem registrar trocos ou acertos administrativos.

Os filtros usam um dia de Fortaleza (padrão: hoje) e entregador. Caixas abertos de turnos anteriores permanecem pendentes até o acerto; a coluna Total no sistema inclui o troco e os recebimentos de todo o turno, como no fechamento. Fechamentos quitados são consultados pelo dia do fim do período (fim exclusivo à meia-noite pertence ao dia anterior).

**Disponível** exige entregador e usuário ativos e nenhuma corrida atribuída/em andamento. O servidor também bloqueia o fechamento se houver corrida ativa, mesmo que o botão tenha sido habilitado antes do despacho.

O lápis registra acertos parciais com valores separados por dinheiro, Pix, cartão e online. O gráfico mostra seus totais e histórico. Valores já conferidos são descontados da conferência seguinte. O ícone de caixa abre o fechamento definitivo. Troco de entrada aumenta o dinheiro em poder do entregador; troco de saída representa devolução à central. Trocos e parciais preservam autor, observação e horário; chaves de idempotência evitam duplicação. Não é permitido retirar ou conferir mais que o saldo disponível. Lançamentos não são apagados ou editados retroativamente.

**Vales:** a operação lança em **Fech. Pendentes** (coluna Vales) ou no botão **Lançar Vale** do fechamento, com valor e motivo opcional. Data, hora, entregador e caixa são registrados automaticamente na tabela `vales`. Pode haver vários por turno. Enquanto o caixa está aberto, o vale pode ser excluído; depois do fechamento, não. O total entra sozinho no valor informado (não é mais digitado) e é abatido do dinheiro a entregar no dia. Em **Histórico de Vales** ficam todos os vales, por período ou só os pendentes. **Criar vale avulso** lança débito ou crédito para qualquer entregador, mesmo sem caixa aberto: não muda o caixa do dia e entra no repasse a partir da data de desconto. O vale continua pendente até alguém dar baixa, o que pode ser feito a qualquer momento (e desfeito em Reabrir).

**Valor líquido a repassar, no fechamento = dinheiro + cartão recebidos + fundo inicial + troco líquido − parciais − vales.** Enquanto o operador digita dinheiro e cartão em Informado, o destaque mostra em vermelho quanto falta repassar, até zerar, ou em verde o que passou. **Ao fechar com diferença, o sistema lança sozinho um vale: FALTA, que desconta do próximo repasse, ou CREDITO, que soma.** Esses lançamentos não mudam os totais do caixa do dia. O cartão entra no total para a conta fechar mesmo se o cliente trocar a forma de pagamento na entrega. Já o saldo em dinheiro, guardado no fechamento e mostrado no Financeiro, não inclui cartão.

**Saldo restante para ADM no caixa diário = dinheiro recebido + fundo inicial + troco líquido − parciais em dinheiro − vales do turno.** O ganho do entregador não sai do caixa: é pago no repasse, normalmente na semana seguinte. Fechamentos anteriores a essa regra guardam o saldo com o ganho descontado. Pix/cartão/online continuam diretamente com a loja. Esta fórmula substitui a simplificação da seção anterior para caixas com abertura; caixas antigos são preservados. A diferença de conferência continua separada, sem alterar automaticamente o valor das entregas. O parcial exibido na modal vem dos lançamentos, não de um campo livre.

Fech. Geral mostra a movimentação do dia e os totais por forma de pagamento. O dinheiro após parciais é um total anterior ao acerto final, não saldo bancário. Encerrar exige dia terminado e todos os caixas daquele dia quitados. O encerramento sempre inclui toda a operação, mesmo com filtro individual, e arquiva uma fotografia imutável com autor/data/observação. Novas aberturas ou fechamentos retroativos no dia encerrado são rejeitados. Não há transferência bancária automática.

## Catálogo de bairros

O populador prisma/popular.js aplica o catálogo de 59 bairros da operação Floriano/PI uma única vez, controlado por cfg_cargas. Em bairros existentes, atualiza a taxa base informada, preservando ganhos já definidos, tarifas específicas de lojas e pedidos. Não restaura bairros excluídos. Bairros novos têm ganho igual à taxa; Princesa do Sul e Vila Leal ficam sob consulta, sem aceitar chamados até definição administrativa da taxa e do ganho. O nome Barão - Nossa Senhora da Guia pertence ao grupo de R$ 9,00 conforme a lista enviada. Reiniciar ou executar novamente npm run db:popular não sobrescreve alterações posteriores.

## Mapa da central

Na tela Entregas, a central vê os entregadores em corrida em um mapa pequeno, que pode ser expandido. O ponto aparece enquanto o entregador compartilha a localização na corrida e some 2 minutos após a última posição. Empresas e entregadores não veem esse mapa. As imagens vêm do OpenStreetMap, gratuito e sem garantia de disponibilidade; se o uso crescer muito, troque por um serviço contratado em `MapaEntregadores.jsx` e na política de segurança (`nginx.conf` e `hospedagem.js`).
