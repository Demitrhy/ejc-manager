# EJC 2027

**Paróquia Nossa Senhora da Assunção**

O EJC 2027 reúne a agenda pública, a inscrição de candidatos, as fichas dos jovens, o histórico de liderança e a chamada dos Encontrões. O menu lateral agrupa os acessos da paróquia, da equipe e dos Encontrões. O tour começa automaticamente ao abrir o sistema e percorre 13 etapas na prévia. [Guia da equipe](./docs/guia-equipe.md)

| Onde entrar | Como usar |
| --- | --- |
| `/` | Calendário público e botão **Tour pelo projeto** |
| `/?tour=1` | Iniciar o tour público pelo endereço direto |
| `/gestao` | Acessar o painel e o tour guiado das telas de gestão |
| `/inscricao` ou `/cadastro` | Ficha pública do jovem, sem o menu da equipe |
| `/presenca#…` | Confirmar a presença pelo link gerado na chamada |

As doze datas de 2027 são previsões. A primeira é **31 de janeiro**. As migrações criam o calendário, as edições de referência e a estrutura do banco sem cadastrar pessoas.

## Prévia com dados fictícios

Depois de instalar as dependências com **npm ci**, execute **npm run previa** e abra **previa.html** no navegador. Esse arquivo reúne as telas, a agenda e os dados fictícios em uma única página. No servidor de desenvolvimento, use **Abrir demonstração** ou acesse **/previa.html**. Para abrir direto no cartaz, acrescente **#qr** ao endereço.

- **Visão geral** abre o painel da equipe. Em **Jovens**, escolha **Abrir ficha pública**.
- **Ver QR Code** mostra o cartaz imprimível e o celular. Na prévia, o QR abre a tela simulada do jovem; use também **Simular leitura do QR** e depois **Confirmar minha presença**. A chamada de janeiro passa de 45 para 46 presentes entre 56 jovens. **Ver chamada** mostra a lista atualizada.
- Em **Área da equipe**, escolha **Frequência anual** e selecione **2026** para ver as chamadas encerradas dos doze meses.
- **Simular primeiro acesso** permite digitar o código exibido abaixo do celular. O QR da prévia só pode ser aberto por outro aparelho quando o arquivo está num endereço acessível à rede.
- Os dados ficam na memória da aba. **Reiniciar prévia** ou recarregar a página restaura os exemplos. A publicação usa o D1 e exige autenticação da equipe para acessar as fichas.

## Acesso da equipe e ficha pública

A equipe entra em **/gestao**. Em **Edições**, abra as inscrições do ano escolhido. Em **Jovens**, use **Abrir ficha pública**. No site publicado, **Copiar link** fornece o endereço **/inscricao**. Quem preenche a ficha vê apenas a edição aberta, as etapas do cadastro e o recibo.

O comando **npm run previa** gera **previa.html** para a equipe e **cadastro.html** para demonstrar a ficha isolada. Os exemplos são temporários e cada aba tem seus próprios dados. Use o site conectado ao D1 para receber fichas reais.

## Rodar no computador

Instale o Node.js 24 LTS e o Git. Na pasta que contém `package.json`, execute:

```sh
npm ci
npm run dev
```

Abra o endereço local indicado pelo Vite, geralmente [localhost:5173](http://localhost:5173). O primeiro comando instala as versões do arquivo de lock. O segundo aplica as migrações pendentes no D1 local e inicia React e Hono. O banco de desenvolvimento fica em `.wrangler/state/`. É possível trabalhar localmente antes de criar uma conta na Cloudflare.

| Comando | O que faz |
| --- | --- |
| `npm run db:local` | Aplica as migrações no D1 do computador. |
| `npm run build` | Confere os tipos da interface e da API e gera os arquivos de publicação em `dist/`. |
| `npm run preview` | Abre a última compilação com o D1 local. Execute o build antes. |
| `npm run db:remote` | Aplica migrações no banco da conta Cloudflare configurada. |
| `npm run release` | Aplica as migrações remotas e publica a compilação já gerada. Uso na branch de produção. |
| `npm run deploy` | Compila e executa a publicação completa a partir do computador autenticado. |

Na primeira execução de `npm run dev`, o projeto gera a chave local em **.dev.vars** e aplica as migrações. Abra esse arquivo na raiz do projeto e copie o valor após `EJC_ADMIN_SECRET=`. Escolha **Área da equipe** no site. O banco local, as chaves e os arquivos de sessão ficam fora do Git. O cadastro público começa fechado. Para liberá-lo, entre em **Edições** e escolha **Abrir inscrições**.


## Círculos e perfis no D1

Aplique as migrações em ordem até **0007_perfil.sql** antes de publicar a API. A migração 0007 acrescenta a imagem de perfil opcional e mantém as fichas existentes com as iniciais. A 0006 preserva os responsáveis já registrados e permite vários líderes e coordenadores por cor e edição. A ficha pública mostra o nome de uso dos responsáveis da edição aberta. O jovem escolhe o círculo em **Igreja** e a equipe confere a escolha em **Jovens**.

## Conectar o projeto à Cloudflare

### Configurar a chave de produção

Você pode publicar o calendário e depois definir **`EJC_ADMIN_SECRET`** no Worker em **Settings → Variables and Secrets → Add → Secret**. Use uma chave aleatória de produção com pelo menos 20 caracteres. Para um Worker já criado, a alternativa no terminal é `npx wrangler secret put EJC_ADMIN_SECRET`. Informe o valor no prompt. Guarde a chave em um gerenciador de senhas e mantenha os acessos de desenvolvimento e produção separados. [Segredos dos Workers](https://developers.cloudflare.com/workers/configuration/secrets/)

A variável `ANO_GESTAO` define o ano de referência para serviço e coordenação. O D1, os limites de requisições e o ano estão vinculados ao Worker no arquivo `wrangler.jsonc`.

A ficha aceita um avatar do projeto ou uma foto JPEG de até 64 KiB após o recorte no navegador. O D1 guarda apenas uma imagem por ficha. A listagem da equipe pede a foto por uma rota autenticada e carrega as imagens conforme as linhas ficam visíveis.

### 1. Conferir o D1 de produção

O Worker usa o banco D1 **cosmosdw** pelo vínculo **DB** de [wrangler.jsonc](./wrangler.jsonc). Na Cloudflare, confira o **Database ID** desse banco antes de aplicar as migrações. A API usa o mesmo vínculo para os jovens, os círculos e a frequência. O desenvolvimento usa uma cópia local.

### 2. Enviar para o GitHub

Crie um repositório vazio no GitHub, preferencialmente privado. Abra o terminal na pasta que contém este README. Na cópia que veio do ZIP, inicialize o Git com `git init -b main`. A pasta de trabalho original já tem a branch `main` inicializada.

Revise o endereço abaixo e substitua `SEU_USUARIO` pelo usuário ou organização que vai administrar o repositório.

```sh
git add .
git status
git commit -m "Configura o EJC 2027 e o calendário dos Encontrões"
git remote add origin https://github.com/SEU_USUARIO/ejc-2027.git
git push -u origin main
```

O [fluxo do GitHub Actions](./.github/workflows/build.yml) instala as dependências e compila a aplicação a cada push ou pull request para `main`. A publicação fica a cargo do Workers Builds.

### 3. Publicar pelo Workers Builds

Em **Workers & Pages**, crie um Worker a partir do GitHub ou conecte o repositório a um Worker existente em **Settings → Build**. Escolha o mesmo nome de `wrangler.jsonc` e configure o projeto.

| Configuração | Valor |
| --- | --- |
| Tipo do projeto | Worker com arquivos estáticos |
| Nome | `ejc-2027` |
| Diretório raiz | `/` |
| Branch de produção | `main` |
| Node.js | `24`, definido em `.nvmrc` |
| Build command | `npm run build` |
| Deploy command | `npm run release` |
| Builds de outras branches | Desativados até existir um D1 separado para homologação |

O comando de publicação exige um token de build com permissão para publicar o Worker e editar o D1 da conta. Confira **Account → D1 → Edit** ao escolher ou editar o token de build no painel. A configuração automática de tokens pode exigir esse ajuste. [Configuração e permissões do Workers Builds](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/)

A publicação aplica os arquivos SQL pendentes antes de ativar a versão do Worker. A primeira publicação cria o calendário. Na próxima, o Wrangler verifica quais migrações já foram aplicadas. O Vite gera a configuração de publicação em `dist/worker/` e indica o caminho ao Wrangler. [React com Vite](https://developers.cloudflare.com/workers/framework-guides/web-apps/react/) · [Migrações do D1](https://developers.cloudflare.com/d1/reference/migrations/)

Depois da publicação, abra o endereço `workers.dev` do projeto. Para usar um subdomínio da paróquia, escolha **Settings → Domains & Routes → Add → Custom Domain** no Worker e informe um subdomínio de uma zona da conta. [Domínio personalizado](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)

## Organização do código

| Pasta | Responsabilidade |
| --- | --- |
| `src/` | Interface React, datas em português e exportação da agenda |
| `shared/` | Tipos que a API e a interface compartilham |
| `api/index.ts` | Rotas Hono e composição das dependências por requisição |
| `api/Controllers/` | Validação de parâmetros HTTP e respostas |
| `api/Services/` | Casos de uso e regras do EJC |
| `api/Repositories/` | Persistência via D1 com parâmetros vinculados |
| `api/Scripts/` | Consultas SQL da aplicação |
| `database/migrations/` | Estrutura e carga inicial versionadas |

A API segue o fluxo controller → interface de serviço → serviço → interface de repositório → repositório. O Worker entrega a ligação `DB` ao repositório. O navegador consulta a API na mesma origem.

## Dados e regras

- O calendário continua disponível em `GET /api/encontroes?ano=2027`. O formulário público usa `GET /api/inscricoes` e `POST /api/inscricoes`. As consultas de cadastro, relatórios e comandos da equipe exigem sessão em `/api/gestao/*`.
- A equipe inicia a sessão em `POST /api/sessao`. A validação da chave ocorre no Worker. O acesso à gestão dura oito horas. A versão atual possui uma chave comum da equipe e uma identificação individual para o jovem no fluxo de frequência.
- Fichas de inscrição e participação possuem registros próprios. Na confirmação da participação, a equipe confere a edição e o círculo indicados na ficha. A ficha usa versão para evitar que uma gravação antiga sobrescreva alterações de outra pessoa.
- A regra de liderança permite atuação quando `anoEJC < ANO_GESTAO` e o ano da função é posterior à edição de origem, até a gestão. As respostas negativas e as atuações ficam no D1. A cor e o ano são copiados para cada lista de presença na primeira abertura.
- O endereço do cartaz inclui um identificador aleatório no fragmento da URL. O jovem se identifica com um código individual emitido pela equipe. A confirmação é um POST explícito. A gravação verifica janela, vínculo e lista dentro do SQL. A chave de presença é formada pelo evento e pelo jovem.
- A administração pode lançar na recepção e acompanhar a frequência anual. Os exemplos do tour público ficam só na apresentação.

## Documentação

- [Guia da equipe](./docs/guia-equipe.md)
- [ViaCEP](https://viacep.com.br/) para consulta de oito dígitos com opção de digitação manual.
- [Transações em lote do Cloudflare D1](https://developers.cloudflare.com/d1/worker-api/d1-database/) para gravar a ficha e suas relações.
- [Limites de requisições do Worker](https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/) para login, envio de fichas e identificação na recepção.

## Capa do calendário

Manrope e Newsreader são distribuídas pelo Fontsource com a licença SIL OFL. Os ícones vêm de Lucide. A [ilustração do calendário](./public/encontrao.webp) foi criada para o projeto com o gerador de imagens integrado da OpenAI. O [pedido de criação](./docs/ilustracao.md) descreve a cena.
