# Guia da equipe · EJC 2027

## Conhecer o sistema

O menu lateral fica visível desde a tela inicial. No computador, o botão no topo do menu lateral permite recolher o menu e usar apenas os ícones. Passe o ponteiro sobre cada ícone para ver o nome. No celular, toque em **Abrir menu** e escolha a tela desejada.

O tour começa automaticamente ao abrir o sistema. Use **Avançar**, **Voltar**, os segmentos da barra de progresso ou as teclas ← e →. **Pular tour** e **Esc** encerram o guia. O botão **Tour pelo projeto** no topo permite recomeçar.

Na prévia, as 13 etapas mostram o calendário, o painel, as edições e os círculos, a ficha de inscrição, a seleção, os jovens, o histórico de serviço, a chamada, a leitura do QR Code, a recepção, a frequência anual e os cadastros recentes. A etapa do celular permite interromper o tour para simular a leitura. No site público, as etapas da equipe usam exemplos ilustrativos. Após o acesso à gestão, o guia percorre as telas autorizadas.

| Acesso | Finalidade |
| --- | --- |
| `/` | Serviço público com o calendário anual e os arquivos de agenda |
| `/?tour=1` | Tour público com exemplos ilustrativos |
| `/gestao` | Painel da equipe, protegido pela chave de acesso |
| `/inscricao` | Inscrição de candidato para a única edição que estiver aberta |
| `/presenca#…` | Leitura do QR Code do Encontrão, com confirmação pelo jovem |

## Primeiro acesso local

1. Use o Node.js 24. Na raiz do projeto, rode `npm ci` e depois `npm run dev`.
2. O primeiro início cria o arquivo **.dev.vars** na pasta que contém o `package.json`. A chave local é aleatória. Se o arquivo já existir, o sistema o preserva.
3. Abra esse arquivo no editor de texto e copie somente o valor à direita de `EJC_ADMIN_SECRET=`.
4. Abra o endereço mostrado pelo Vite e escolha **Área da equipe**. Cole a chave e clique em **Entrar na gestão**.
5. Use dados fictícios durante a preparação. O calendário contém os últimos domingos de 2027. Os totais serão preenchidos com os registros da paróquia.

## Cadastrar ou inscrever um jovem

- **Jovens** permite cadastrar quem já participou do EJC. Procure primeiro pelo nome, como a pessoa prefere ser chamada, comunidade ou pelo final do telefone. Pessoas da mesma família podem compartilhar o telefone. Uma nova ficha com o mesmo nome normalizado, data de nascimento e telefone é tratada como duplicada.
- **Edições e círculos** permite criar outras edições, verificar a distribuição dos jovens e abrir ou encerrar o formulário de inscrição. O cadastro inicial usa o 10º EJC em 2026 como referência e assume o 11º em 2027. Confira a numeração antes da carga definitiva.
- **Inscrições** permite à equipe registrar uma ficha ou acompanhar as recebidas pelo site. Para compartilhar o formulário, abra a edição em **Edições e círculos** e copie o link. O formulário começa fechado. A resposta pública preserva o sigilo das fichas que a equipe já recebeu.
- O formulário coleta nome completo, como a pessoa prefere ser chamada, sexo, nascimento, telefone, endereço, comunidade e pastorais. A consulta envia apenas o CEP ao [ViaCEP](https://viacep.com.br/). Confira o resultado, informe o número, acrescente o complemento se necessário e use o preenchimento manual quando o serviço estiver indisponível.
- Para passar de candidato a encontrista, abra a inscrição e clique em **Editar**. No passo **EJC**, confirme que o jovem participou do encontro, altere a situação para **Ativo** e escolha o círculo. Se a cor estiver em conferência, deixe-a pendente e ajuste a ficha antes de abrir a frequência. A inscrição anterior integra o histórico.
- Na ficha de um participante, a situação pode ser **Ativo**, **Afastado** ou **Inativo**. A frequência mensal é registrada separadamente.

## Registrar serviço e coordenação

A gestão vigente é definida por `ANO_GESTAO` no [wrangler.jsonc](../wrangler.jsonc). O seletor de ano dos relatórios só altera a consulta. A interface e a API liberam o histórico quando o ano do EJC de origem é anterior ao da gestão.

Em 2027, o bloco aparece para quem já fez o EJC até 2026. Para quem fez em 2027, ficará disponível quando a gestão passar a 2028. Cadastre primeiro as edições de origem e serviço. Cada função ocupa uma linha, com o ano e a equipe ou pasta. A Coordenação Geral exige apenas a edição. As respostas negativas ficam distintas das perguntas sem resposta.

## Preparar a entrada pelo QR Code

1. Confira se os jovens estão ativos e se a edição e a cor estão corretas. Em **Jovens**, abra a ficha e clique em **Código para presença**. Confira a identidade antes de entregar o código de 12 caracteres diretamente ao jovem. O código aparece uma vez. A reemissão invalida o anterior.
2. Na versão publicada em HTTPS, entre em **Chamada e QR Code**. Escolha o mês e confira a data. Abra a frequência quando a recepção começar. A duração pode variar de 1 a 12 horas. A abertura é manual e começa naquele instante.
3. A primeira abertura guarda uma cópia da lista de ativos elegíveis, com ano de origem e círculo. Faça as correções de cadastro antes da abertura. Os registros posteriores preservam a referência histórica.
4. Selecione **Exibir QR Code**. A equipe pode imprimir o cartaz ou copiar o link da chamada. O QR Code contém um identificador aleatório do evento. Um endereço com `localhost` só funciona no próprio computador.
5. O jovem lê o QR Code. No primeiro acesso, informa o código pessoal e confere o nome, a edição e o círculo. Quando toca em **Confirmar minha presença**, o sistema grava o horário no D1. Em celular próprio, pode marcar **Lembrar de mim**. Em aparelho compartilhado, escolha **Sair e trocar de pessoa** ao terminar.
6. Na recepção, busque pelo nome e use **Confirmar na recepção** para quem estiver sem celular. O registro manual e o QR Code usam a mesma chave de unicidade por pessoa e evento. Uma nova confirmação recupera o horário original.
7. A equipe pode acompanhar a lista, os números por círculo e as últimas confirmações. A lista se atualiza a cada 15 segundos enquanto houver chamada aberta. Para finalizar, use **Encerrar**. O código expira também ao fim do prazo. Reabrir substitui o QR e preserva a lista e as presenças anteriores.
8. Em **Frequência anual**, escolha o ano e filtre por nome, edição ou círculo. A taxa individual inclui apenas chamadas encerradas, válidas e nas quais o jovem estava na lista. Um traço indica que falta uma chamada elegível.

O cartaz pode ser fotografado e compartilhado. A recepção deve acompanhar a entrada quando a equipe precisar verificar a presença física. Se a conexão cair, use uma lista de contingência sob guarda da equipe. O aplicativo precisa de rede para gravar. O horário registrado pela recepção corresponde à hora do lançamento.

## Publicação e acesso

Use o [README](../README.md) para ligar o GitHub ao D1 e ao Worker. Configure o segredo **EJC_ADMIN_SECRET** na Cloudflare antes de abrir a inscrição pública. Use uma chave de produção própria com pelo menos 20 caracteres aleatórios. A chave local permanece no computador.

A versão inicial utiliza uma chave comum para a equipe, com sessão de oito horas. Os códigos dos jovens identificam apenas o próprio participante no fluxo de presença. O celular pode manter a sessão por uma hora ou, com a opção de lembrar, por até 180 dias. A desativação ou a troca do código invalida o acesso anterior.

Antes da carga de dados reais, alinhe com a paróquia os responsáveis pelo acesso, o tratamento dos dados de menores, a finalidade dos dados pastorais e o prazo de guarda. Para atribuir operações a cada integrante e limitar a equipe por função, ainda será preciso configurar contas individuais e perfis de acesso.
