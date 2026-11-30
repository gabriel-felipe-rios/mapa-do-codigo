<!-- mapa-do-codigo:inicio -->
# Mapa do código

Este bloco é **específico para projetos de código**. Se este projeto não for de código, ignore-o.

O servidor MCP «Mapa do código» já leu e documentou o código deste projeto: as respostas estão **prontas** (documentação de cada arquivo,
quem usa quem, onde cada coisa mora, como o programa roda). Pergunte a ele **antes** de sair varrendo arquivos por conta própria: várias respostas
enxergam ligações que `grep` e `import` não pegam — função global chamada de outro arquivo, ponte entre o back e o front, ID declarado no HTML e lido no JS.

## Começar uma tarefa: entender o terreno
- `indice_navegacao`: a árvore do projeto, uma frase por arquivo. Chame sem `parte` para ver só as pastas; depois abra a que interessa.
- `resumo_pastas`: o que cada pasta faz. Use para descobrir onde uma coisa moraria.
- `pipeline`: a ordem em que o programa roda, em níveis (visão geral → área → bloco → cadeia).

## Achar
- `onde_esta`: você sabe o nome do símbolo → arquivo e linha.
- `busca_semantica`: você só sabe descrever → candidatos. Confirme o candidato antes de agir.
- `glossario`: o que um termo próprio deste projeto quer dizer.

## Antes de editar um arquivo
- `doc_tecnica`: a documentação dele, por seção (comece pela síntese).
- `comentarios`: o porquê escrito no próprio arquivo («isto é de propósito», «não conserte isto»), com a linha.
- `io`: o que ele lê e grava em disco.

## Antes de mudar assinatura, mover ou deletar
- `me_usam`: quem quebra se você mudar a interface dele.
- `relacoes_uso`: a cascata de impacto, só o que quebra de fato.
- `eu_uso`: do que ele depende.
- `grafo_imports`: o desenho de dependências por pasta (lê só `import`; não substitui os três acima).
Renomear uma função global, um ID do HTML ou uma ponte entre o back e o front não dá erro nenhum: a tela só fica vazia.

## Antes de escrever algo novo, e ao ler
- `bibliotecas`: o que o projeto já tem de terceiros, antes de propor mais uma.
- `arquivos_grandes`: o que não cabe numa chamada de agente e precisa ser dividido.
- `grep`, `ler_arquivo`, `listar_pasta`: leitura que respeita o que o usuário tirou do escopo. No `grep`, use `palavra_inteira`
  (em português «todo/toda/todos» colide com o marcador TODO); acento não é dobrado: `funcao` não acha `função`.

Se uma ferramenta não aparecer, está desligada neste projeto: vale o que o servidor listar.
Se a resposta avisar «desatualizado», o índice pode estar velho.
<!-- mapa-do-codigo:fim -->
