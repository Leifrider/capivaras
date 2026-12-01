# listaJá

MVP de lista de tarefas com HTML, CSS, Vanilla JavaScript, Web Components e Supabase. Não usa framework, bundler ou etapa de build.

## Arquivos

- `index.html`: estrutura da página e carregamento do cliente Supabase via CDN.
- `style.css`: estilos globais e responsividade.
- `script.js`: integração Supabase, CRUD e Web Components (`task-form` e `task-list`).
- `supabase.sql`: criação da tabela e políticas de acesso.

## 1. Configurar o Supabase

1. Crie um projeto em https://supabase.com/.
2. Abra **SQL Editor** no painel do projeto.
3. Cole e execute todo o conteúdo de `supabase.sql`.
4. Em **Project Settings → API** (ou Connect, conforme a versão do painel), copie a Project URL e a chave pública `anon`/`publishable`.
5. No começo de `script.js`, substitua:
   - `COLE_AQUI_A_URL_DO_PROJETO` pela Project URL.
   - `COLE_AQUI_SUA_CHAVE_ANON_OU_PUBLISHABLE` pela chave pública.

Não coloque a `service_role`/secret key no navegador, no GitHub ou em qualquer arquivo público.

## 2. Executar localmente

Abra a pasta com VS Code e use uma extensão de servidor estático, como Live Server, ou execute:

```bash
python -m http.server 5500
```

Acesse `http://localhost:5500`.

## 3. Deploy na Vercel

1. Envie os arquivos para um repositório GitHub.
2. Na Vercel, escolha **Add New → Project** e importe o repositório.
3. Framework Preset: **Other**.
4. Build Command e Output Directory: deixe sem build; publique a raiz do projeto.
5. Clique em Deploy. Como é um site estático, não precisa de `vercel.json`, Node.js ou comando de build.

## Segurança: leia antes de publicar

Este protótipo não tem login. As políticas SQL permitem que visitantes anônimos leiam, criem, editem e excluam qualquer tarefa da tabela. Portanto, **não use dados pessoais, privados ou sensíveis**. A chave anon/publishable é pública por definição; a segurança deve ser aplicada por RLS e políticas adequadas, mas as políticas abertas deste MVP não restringem os visitantes. Para um produto real, implemente autenticação e políticas que limitem cada pessoa aos próprios registros. Nunca exponha a chave `service_role`/secret no front-end.

O título e a categoria são validados no formulário, e o conteúdo dinâmico é escapado antes de ser inserido no HTML dos Web Components.
