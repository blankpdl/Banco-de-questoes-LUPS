# QuestionBank — Banco de Questões

Repositório organizado de questões de qualquer disciplina, com navegação inspirada no LeetCode.
Stack: React + TypeScript + Vite + Tailwind CSS + Supabase (PostgreSQL, Auth, Storage). Hospedagem estática no GitHub Pages — sem servidor próprio.

## Funcionalidades

- **Questões**: listagem paginada e ordenável (data, alfabética, dificuldade), pesquisa por título/enunciado/identificador e filtros combináveis (disciplina, assunto, subassunto, dificuldade, status, origem, instituição, tags). Os filtros ficam na URL (compartilháveis e preservados ao atualizar).
- **Página da questão**: enunciado, resolução (aba), anexos com visualização (imagens e PDF) e painel lateral com classificação e metadados.
- **Categorias**: Disciplina → Assunto → Subassunto, totalmente editáveis (nada fixo no código).
- **Upload**: cadastro manual (editor TipTap + fórmulas LaTeX/KaTeX + imagens), anexos PNG/JPG/WEBP/PDF e importação em lote JSON/CSV com revisão antes de gravar. Arquitetura de OCR preparada (`src/services/importers/ocr.ts`).
- **Configurações**: tags (nome e cor), classificações e conta.
- **Auth/RLS**: leitura pública; criar/editar/excluir apenas para administradores (Supabase Auth + políticas RLS + políticas de Storage).

## 1. Configurar o Supabase

1. Crie um projeto em <https://supabase.com>.
2. No **SQL Editor**, execute o conteúdo de [`supabase/migrations/0001_init.sql`](supabase/migrations/0001_init.sql). Isso cria tabelas, índices, triggers, views, políticas RLS e o bucket `question-files`.
3. Em **Authentication → Users**, crie o usuário administrador (e-mail + senha). Em **Authentication → Providers → Email**, desative “Allow new users to sign up” para que ninguém mais crie contas.
4. Torne o usuário administrador executando [`supabase/make_admin.sql`](supabase/make_admin.sql) (troque o e-mail).
5. Em **Project Settings → API**, copie a **Project URL** e a chave **anon / public**. **Nunca** use a `service_role` no frontend.

## 2. Rodar localmente

```bash
cp .env.example .env     # preencha VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY
npm install
npm run dev
npm test                 # testes unitários (utilitários e importação)
npm run build            # typecheck + build de produção
```

## 3. Publicar no GitHub Pages

1. Envie o projeto para um repositório no GitHub (branch `main`).
2. **Settings → Secrets and variables → Actions → New repository secret**: crie `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (valores públicos).
3. **Settings → Pages → Build and deployment → Source: GitHub Actions**.
4. Faça push na `main`: o workflow [`deploy.yml`](.github/workflows/deploy.yml) roda os testes, gera o build e publica em `https://<usuario>.github.io/<repositorio>/`.

Detalhes técnicos:
- **Base path**: o workflow define `VITE_BASE_PATH=/<repositorio>/`; sem a variável, o build usa base relativa (`./`).
- **Rotas**: o app usa `HashRouter` (`/#/questoes/Q-0001`). Atualizar a página ou abrir um link direto nunca gera 404 no GitHub Pages. O workflow também copia `index.html` para `404.html`.
- **Supabase Auth**: se usar domínio próprio ou quiser redirecionamentos, adicione a URL do site em *Authentication → URL Configuration*.

## 4. Importação em lote

Aceita `.json` (array ou `{ "questions": [...] }`) e `.csv` (separador `,` ou `;`, UTF-8). Use os botões “Modelo JSON/CSV” na aba de importação. Colunas aceitas (PT ou EN):

| Campo | Obrigatório | Observação |
|---|---|---|
| `titulo` / `title` | sim | |
| `enunciado` / `statement` | sim | texto simples ou HTML |
| `origem` / `source` | sim | |
| `disciplina` / `discipline` | sim | |
| `assunto` / `subject`, `subassunto` / `subsubject` | não | |
| `dificuldade` / `difficulty` | não | Fácil, Médio, Difícil (padrão: Médio) |
| `resolucao` / `solution` | não | define o status como Resolvido |
| `instituicao` / `institution`, `tags` | não | tags separadas por `;` |

Na revisão você vê erros e avisos por linha, desmarca linhas e escolhe se categorias inexistentes são criadas automaticamente.

## 5. Fórmulas matemáticas

Use o botão **Σ** do editor, ou digite: `\( V = R \cdot I \)` (inline), `\[ ... \]` ou `$$ ... $$` (bloco). O `$` simples não é interpretado como matemática de propósito, para não conflitar com valores em reais (“R$ 5”).

## 6. Decisões de projeto

- **Status derivado**: “Resolvido” = existe resolução; “Sem resposta” = não existe. Um trigger no banco mantém isso consistente. “Alterar status” na página da questão adiciona/remove a resolução.
- **`questions.discipline_id`** foi adicionado à tabela sugerida, para permitir classificar uma questão só pela disciplina; `subject_id` guarda o assunto ou subassunto (o mais específico). A tabela `admins` define quem é administrador.
- **Hierarquia** limitada a Disciplina → Assunto → Subassunto (validada por trigger). Excluir categoria em uso por questões é bloqueado pelo banco.
- **Leitura pública**: o bucket é público para leitura; escrita só para administradores.
- **Persistência**: todos os dados vêm do Supabase. O navegador guarda apenas a sessão do Supabase Auth e a preferência de tema.
- **OCR**: há apenas a interface (`OcrProvider`); nenhuma funcionalidade de OCR foi implementada.

## Estrutura

```
src/
  components/   UI reutilizável, editor, arquivos, questões, categorias, importação
  contexts/     Auth, Catálogo (disciplinas/assuntos/tags), Toasts
  database/     cliente Supabase
  hooks/        useAsync, useOutsideClick
  layouts/      AppLayout (sidebar responsiva)
  pages/        Questões, detalhe, edição, categorias, upload, configurações, login
  services/     acesso ao Supabase (questões, categorias, tags, arquivos, auth, importers)
  styles/       Tailwind + tokens de tema
  types/        tipos de domínio
  utils/        helpers puros (testados)
supabase/       migração SQL e script de administrador
```
