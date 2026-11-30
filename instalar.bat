@echo off
rem Mapa do código · instalador (discussão «Melhorias gerais do programa», D29, D47, D48, D49, D51).
rem Um .bat simples: usa só o que o Windows 10/11 já tem — curl.exe (baixar), tar (abrir .zip),
rem e certutil (conferir o SHA-256). O programa abre pelo «Mapa do código.exe» da raiz, que vem com o repositório.
rem Baixa só de fonte oficial; tudo fica dentro da pasta do programa: nada vai para o Python do computador.
rem Ao abrir, só mostra o menu. Não começa nada sozinho.
chcp 65001 >nul
setlocal EnableExtensions DisableDelayedExpansion
title Mapa do código · instalador

rem ── Onde ele está: a raiz é a pasta que tem Program\Code\ — a do .bat, ou a de cima (rodado de dentro de Workshop\) ──
set "RAIZ=%~dp0"
if exist "%RAIZ%Program\Code\" goto :raiz_ok
for %%I in ("%~dp0..") do set "RAIZ=%%~fI\"
if exist "%RAIZ%Program\Code\" goto :raiz_ok
echo.
echo Rode o instalar.bat de dentro da pasta do Mapa do código ^(a que tem a pasta Program^).
echo.
pause
exit /b 1
:raiz_ok

rem ── Os lugares ──
set "PROG=%RAIZ%Program"
set "RT=%PROG%\External\Runtime"
set "PY=%RT%\python.exe"
set "LIBS=%PROG%\External\libraries"
set "MODELOS=%PROG%\External\ai-models\embeddings"
set "DEPS=%PROG%\Dependencies"
set "CACHE=%PROG%\Internal\cache\instalador"
rem As listas de bibliotecas moram neste .bat (ver :escrever_requirements): ele funciona sozinho, sem Workshop\.
set "REQ=%TEMP%\mdc-requirements.txt"
set "REQ_DEPS=%TEMP%\mdc-requirements-dependencies.txt"
set "LANCADOR=%RAIZ%Mapa do código.exe"
set "CURL=%SystemRoot%\System32\curl.exe"
set "TAR=%SystemRoot%\System32\tar.exe"

rem ── O que vem de onde: fonte oficial, versão e SHA-256 fixados (conferidos em 2026-11-29) ──
set "PY_URL=https://www.python.org/ftp/python/3.11.9/python-3.11.9-embed-amd64.zip"
set "PY_SHA=009d6bf7e3b2ddca3d784fa09f90fe54336d5b60f0e0f305c37f400bf83cfd3b"
set "GETPIP_URL=https://bootstrap.pypa.io/get-pip.py"
set "D3_URL=https://cdn.jsdelivr.net/npm/d3@7.9.0/dist/d3.min.js"
set "D3_SHA=f2094bbf6141b359722c4fe454eb6c4b0f0e42cc10cc7af921fc158fceb86539"
set "MARKED_URL=https://cdn.jsdelivr.net/npm/marked@15.0.12/marked.min.js"
set "MARKED_SHA=3e7e7d7feb3e5d58cb6c804f68ab5c24cc7e5eb6270fd6e5cbb9124739217d0c"
set "PRISMCSS_URL=https://cdn.jsdelivr.net/npm/prismjs@1.30.0/themes/prism.min.css"
set "PRISMCSS_SHA=928e23e6b9fcef82c5f1d1f05b6f7fc5a6e187c60195e59fbf16fc9d071ee057"
rem O prism.js é o núcleo do Prism 1.30.0 e as 297 línguas da lista do prism.js de antes, juntados pelo
rem «combine» do jsDelivr. Um endereço só passa do limite do jsDelivr, por isso são cinco partes, emendadas
rem nesta ordem com uma quebra de linha entre elas. A ordem é a das dependências do components.json do
rem próprio Prism (a ordem alfabética da lista quebraria: o arduino estende o cpp).
set "PRISM_URL_1=https://cdn.jsdelivr.net/combine/npm/prismjs@1.30.0/components/prism-core.min.js,npm/prismjs@1.30.0/components/prism-markup.min.js,npm/prismjs@1.30.0/components/prism-css.min.js,npm/prismjs@1.30.0/components/prism-clike.min.js,npm/prismjs@1.30.0/components/prism-regex.min.js,npm/prismjs@1.30.0/components/prism-javascript.min.js,npm/prismjs@1.30.0/components/prism-abap.min.js,npm/prismjs@1.30.0/components/prism-abnf.min.js,npm/prismjs@1.30.0/components/prism-actionscript.min.js,npm/prismjs@1.30.0/components/prism-ada.min.js,npm/prismjs@1.30.0/components/prism-agda.min.js,npm/prismjs@1.30.0/components/prism-al.min.js,npm/prismjs@1.30.0/components/prism-antlr4.min.js,npm/prismjs@1.30.0/components/prism-apacheconf.min.js,npm/prismjs@1.30.0/components/prism-sql.min.js,npm/prismjs@1.30.0/components/prism-apex.min.js,npm/prismjs@1.30.0/components/prism-apl.min.js,npm/prismjs@1.30.0/components/prism-applescript.min.js,npm/prismjs@1.30.0/components/prism-aql.min.js,npm/prismjs@1.30.0/components/prism-c.min.js,npm/prismjs@1.30.0/components/prism-cpp.min.js,npm/prismjs@1.30.0/components/prism-arduino.min.js,npm/prismjs@1.30.0/components/prism-arff.min.js,npm/prismjs@1.30.0/components/prism-armasm.min.js,npm/prismjs@1.30.0/components/prism-bash.min.js,npm/prismjs@1.30.0/components/prism-yaml.min.js,npm/prismjs@1.30.0/components/prism-markdown.min.js,npm/prismjs@1.30.0/components/prism-arturo.min.js,npm/prismjs@1.30.0/components/prism-asciidoc.min.js,npm/prismjs@1.30.0/components/prism-csharp.min.js,npm/prismjs@1.30.0/components/prism-aspnet.min.js,npm/prismjs@1.30.0/components/prism-asm6502.min.js,npm/prismjs@1.30.0/components/prism-asmatmel.min.js,npm/prismjs@1.30.0/components/prism-autohotkey.min.js,npm/prismjs@1.30.0/components/prism-autoit.min.js,npm/prismjs@1.30.0/components/prism-avisynth.min.js,npm/prismjs@1.30.0/components/prism-avro-idl.min.js,npm/prismjs@1.30.0/components/prism-awk.min.js,npm/prismjs@1.30.0/components/prism-basic.min.js,npm/prismjs@1.30.0/components/prism-batch.min.js,npm/prismjs@1.30.0/components/prism-bbcode.min.js,npm/prismjs@1.30.0/components/prism-bbj.min.js,npm/prismjs@1.30.0/components/prism-bicep.min.js,npm/prismjs@1.30.0/components/prism-birb.min.js,npm/prismjs@1.30.0/components/prism-bison.min.js,npm/prismjs@1.30.0/components/prism-bnf.min.js,npm/prismjs@1.30.0/components/prism-bqn.min.js,npm/prismjs@1.30.0/components/prism-brainfuck.min.js,npm/prismjs@1.30.0/components/prism-brightscript.min.js,npm/prismjs@1.30.0/components/prism-bro.min.js,npm/prismjs@1.30.0/components/prism-bsl.min.js,npm/prismjs@1.30.0/components/prism-cfscript.min.js,npm/prismjs@1.30.0/components/prism-chaiscript.min.js,npm/prismjs@1.30.0/components/prism-cil.min.js,npm/prismjs@1.30.0/components/prism-cilkc.min.js,npm/prismjs@1.30.0/components/prism-cilkcpp.min.js,npm/prismjs@1.30.0/components/prism-clojure.min.js,npm/prismjs@1.30.0/components/prism-cmake.min.js,npm/prismjs@1.30.0/components/prism-cobol.min.js,npm/prismjs@1.30.0/components/prism-coffeescript.min.js"
set "PRISM_URL_2=https://cdn.jsdelivr.net/combine/npm/prismjs@1.30.0/components/prism-concurnas.min.js,npm/prismjs@1.30.0/components/prism-csp.min.js,npm/prismjs@1.30.0/components/prism-cooklang.min.js,npm/prismjs@1.30.0/components/prism-coq.min.js,npm/prismjs@1.30.0/components/prism-ruby.min.js,npm/prismjs@1.30.0/components/prism-crystal.min.js,npm/prismjs@1.30.0/components/prism-css-extras.min.js,npm/prismjs@1.30.0/components/prism-csv.min.js,npm/prismjs@1.30.0/components/prism-cue.min.js,npm/prismjs@1.30.0/components/prism-cypher.min.js,npm/prismjs@1.30.0/components/prism-d.min.js,npm/prismjs@1.30.0/components/prism-dart.min.js,npm/prismjs@1.30.0/components/prism-dataweave.min.js,npm/prismjs@1.30.0/components/prism-dax.min.js,npm/prismjs@1.30.0/components/prism-dhall.min.js,npm/prismjs@1.30.0/components/prism-diff.min.js,npm/prismjs@1.30.0/components/prism-markup-templating.min.js,npm/prismjs@1.30.0/components/prism-django.min.js,npm/prismjs@1.30.0/components/prism-dns-zone-file.min.js,npm/prismjs@1.30.0/components/prism-docker.min.js,npm/prismjs@1.30.0/components/prism-dot.min.js,npm/prismjs@1.30.0/components/prism-ebnf.min.js,npm/prismjs@1.30.0/components/prism-editorconfig.min.js,npm/prismjs@1.30.0/components/prism-eiffel.min.js,npm/prismjs@1.30.0/components/prism-ejs.min.js,npm/prismjs@1.30.0/components/prism-elixir.min.js,npm/prismjs@1.30.0/components/prism-elm.min.js,npm/prismjs@1.30.0/components/prism-lua.min.js,npm/prismjs@1.30.0/components/prism-etlua.min.js,npm/prismjs@1.30.0/components/prism-erb.min.js,npm/prismjs@1.30.0/components/prism-erlang.min.js,npm/prismjs@1.30.0/components/prism-excel-formula.min.js,npm/prismjs@1.30.0/components/prism-fsharp.min.js,npm/prismjs@1.30.0/components/prism-factor.min.js,npm/prismjs@1.30.0/components/prism-false.min.js,npm/prismjs@1.30.0/components/prism-firestore-security-rules.min.js,npm/prismjs@1.30.0/components/prism-flow.min.js,npm/prismjs@1.30.0/components/prism-fortran.min.js,npm/prismjs@1.30.0/components/prism-ftl.min.js,npm/prismjs@1.30.0/components/prism-gml.min.js,npm/prismjs@1.30.0/components/prism-gap.min.js,npm/prismjs@1.30.0/components/prism-gcode.min.js,npm/prismjs@1.30.0/components/prism-gdscript.min.js,npm/prismjs@1.30.0/components/prism-gedcom.min.js,npm/prismjs@1.30.0/components/prism-gettext.min.js,npm/prismjs@1.30.0/components/prism-gherkin.min.js,npm/prismjs@1.30.0/components/prism-git.min.js,npm/prismjs@1.30.0/components/prism-glsl.min.js,npm/prismjs@1.30.0/components/prism-gn.min.js,npm/prismjs@1.30.0/components/prism-linker-script.min.js,npm/prismjs@1.30.0/components/prism-go.min.js,npm/prismjs@1.30.0/components/prism-go-module.min.js,npm/prismjs@1.30.0/components/prism-gradle.min.js,npm/prismjs@1.30.0/components/prism-graphql.min.js,npm/prismjs@1.30.0/components/prism-groovy.min.js,npm/prismjs@1.30.0/components/prism-less.min.js,npm/prismjs@1.30.0/components/prism-scss.min.js,npm/prismjs@1.30.0/components/prism-textile.min.js,npm/prismjs@1.30.0/components/prism-haml.min.js,npm/prismjs@1.30.0/components/prism-handlebars.min.js"
set "PRISM_URL_3=https://cdn.jsdelivr.net/combine/npm/prismjs@1.30.0/components/prism-haskell.min.js,npm/prismjs@1.30.0/components/prism-haxe.min.js,npm/prismjs@1.30.0/components/prism-hcl.min.js,npm/prismjs@1.30.0/components/prism-hlsl.min.js,npm/prismjs@1.30.0/components/prism-hoon.min.js,npm/prismjs@1.30.0/components/prism-hpkp.min.js,npm/prismjs@1.30.0/components/prism-hsts.min.js,npm/prismjs@1.30.0/components/prism-json.min.js,npm/prismjs@1.30.0/components/prism-uri.min.js,npm/prismjs@1.30.0/components/prism-http.min.js,npm/prismjs@1.30.0/components/prism-ichigojam.min.js,npm/prismjs@1.30.0/components/prism-icon.min.js,npm/prismjs@1.30.0/components/prism-icu-message-format.min.js,npm/prismjs@1.30.0/components/prism-idris.min.js,npm/prismjs@1.30.0/components/prism-ignore.min.js,npm/prismjs@1.30.0/components/prism-inform7.min.js,npm/prismjs@1.30.0/components/prism-ini.min.js,npm/prismjs@1.30.0/components/prism-io.min.js,npm/prismjs@1.30.0/components/prism-j.min.js,npm/prismjs@1.30.0/components/prism-java.min.js,npm/prismjs@1.30.0/components/prism-php.min.js,npm/prismjs@1.30.0/components/prism-javadoclike.min.js,npm/prismjs@1.30.0/components/prism-scala.min.js,npm/prismjs@1.30.0/components/prism-javadoc.min.js,npm/prismjs@1.30.0/components/prism-javastacktrace.min.js,npm/prismjs@1.30.0/components/prism-jexl.min.js,npm/prismjs@1.30.0/components/prism-jolie.min.js,npm/prismjs@1.30.0/components/prism-jq.min.js,npm/prismjs@1.30.0/components/prism-js-templates.min.js,npm/prismjs@1.30.0/components/prism-typescript.min.js,npm/prismjs@1.30.0/components/prism-jsdoc.min.js,npm/prismjs@1.30.0/components/prism-n4js.min.js,npm/prismjs@1.30.0/components/prism-js-extras.min.js,npm/prismjs@1.30.0/components/prism-json5.min.js,npm/prismjs@1.30.0/components/prism-jsonp.min.js,npm/prismjs@1.30.0/components/prism-jsstacktrace.min.js,npm/prismjs@1.30.0/components/prism-julia.min.js,npm/prismjs@1.30.0/components/prism-keepalived.min.js,npm/prismjs@1.30.0/components/prism-keyman.min.js,npm/prismjs@1.30.0/components/prism-kotlin.min.js,npm/prismjs@1.30.0/components/prism-kumir.min.js,npm/prismjs@1.30.0/components/prism-kusto.min.js,npm/prismjs@1.30.0/components/prism-latex.min.js,npm/prismjs@1.30.0/components/prism-latte.min.js,npm/prismjs@1.30.0/components/prism-scheme.min.js,npm/prismjs@1.30.0/components/prism-lilypond.min.js,npm/prismjs@1.30.0/components/prism-liquid.min.js,npm/prismjs@1.30.0/components/prism-lisp.min.js,npm/prismjs@1.30.0/components/prism-livescript.min.js,npm/prismjs@1.30.0/components/prism-llvm.min.js,npm/prismjs@1.30.0/components/prism-log.min.js,npm/prismjs@1.30.0/components/prism-lolcode.min.js,npm/prismjs@1.30.0/components/prism-magma.min.js,npm/prismjs@1.30.0/components/prism-makefile.min.js,npm/prismjs@1.30.0/components/prism-mata.min.js,npm/prismjs@1.30.0/components/prism-matlab.min.js,npm/prismjs@1.30.0/components/prism-maxscript.min.js,npm/prismjs@1.30.0/components/prism-mel.min.js,npm/prismjs@1.30.0/components/prism-mermaid.min.js,npm/prismjs@1.30.0/components/prism-metafont.min.js"
set "PRISM_URL_4=https://cdn.jsdelivr.net/combine/npm/prismjs@1.30.0/components/prism-mizar.min.js,npm/prismjs@1.30.0/components/prism-mongodb.min.js,npm/prismjs@1.30.0/components/prism-monkey.min.js,npm/prismjs@1.30.0/components/prism-moonscript.min.js,npm/prismjs@1.30.0/components/prism-n1ql.min.js,npm/prismjs@1.30.0/components/prism-nand2tetris-hdl.min.js,npm/prismjs@1.30.0/components/prism-naniscript.min.js,npm/prismjs@1.30.0/components/prism-nasm.min.js,npm/prismjs@1.30.0/components/prism-neon.min.js,npm/prismjs@1.30.0/components/prism-nevod.min.js,npm/prismjs@1.30.0/components/prism-nginx.min.js,npm/prismjs@1.30.0/components/prism-nim.min.js,npm/prismjs@1.30.0/components/prism-nix.min.js,npm/prismjs@1.30.0/components/prism-nsis.min.js,npm/prismjs@1.30.0/components/prism-objectivec.min.js,npm/prismjs@1.30.0/components/prism-ocaml.min.js,npm/prismjs@1.30.0/components/prism-odin.min.js,npm/prismjs@1.30.0/components/prism-opencl.min.js,npm/prismjs@1.30.0/components/prism-openqasm.min.js,npm/prismjs@1.30.0/components/prism-oz.min.js,npm/prismjs@1.30.0/components/prism-parigp.min.js,npm/prismjs@1.30.0/components/prism-parser.min.js,npm/prismjs@1.30.0/components/prism-pascal.min.js,npm/prismjs@1.30.0/components/prism-pascaligo.min.js,npm/prismjs@1.30.0/components/prism-psl.min.js,npm/prismjs@1.30.0/components/prism-pcaxis.min.js,npm/prismjs@1.30.0/components/prism-peoplecode.min.js,npm/prismjs@1.30.0/components/prism-perl.min.js,npm/prismjs@1.30.0/components/prism-phpdoc.min.js,npm/prismjs@1.30.0/components/prism-php-extras.min.js,npm/prismjs@1.30.0/components/prism-plant-uml.min.js,npm/prismjs@1.30.0/components/prism-plsql.min.js,npm/prismjs@1.30.0/components/prism-powerquery.min.js,npm/prismjs@1.30.0/components/prism-powershell.min.js,npm/prismjs@1.30.0/components/prism-processing.min.js,npm/prismjs@1.30.0/components/prism-prolog.min.js,npm/prismjs@1.30.0/components/prism-promql.min.js,npm/prismjs@1.30.0/components/prism-properties.min.js,npm/prismjs@1.30.0/components/prism-protobuf.min.js,npm/prismjs@1.30.0/components/prism-stylus.min.js,npm/prismjs@1.30.0/components/prism-twig.min.js,npm/prismjs@1.30.0/components/prism-pug.min.js,npm/prismjs@1.30.0/components/prism-puppet.min.js,npm/prismjs@1.30.0/components/prism-pure.min.js,npm/prismjs@1.30.0/components/prism-purebasic.min.js,npm/prismjs@1.30.0/components/prism-purescript.min.js,npm/prismjs@1.30.0/components/prism-python.min.js,npm/prismjs@1.30.0/components/prism-qsharp.min.js,npm/prismjs@1.30.0/components/prism-q.min.js,npm/prismjs@1.30.0/components/prism-qml.min.js,npm/prismjs@1.30.0/components/prism-qore.min.js,npm/prismjs@1.30.0/components/prism-r.min.js,npm/prismjs@1.30.0/components/prism-racket.min.js,npm/prismjs@1.30.0/components/prism-cshtml.min.js,npm/prismjs@1.30.0/components/prism-jsx.min.js,npm/prismjs@1.30.0/components/prism-tsx.min.js,npm/prismjs@1.30.0/components/prism-reason.min.js,npm/prismjs@1.30.0/components/prism-rego.min.js,npm/prismjs@1.30.0/components/prism-renpy.min.js,npm/prismjs@1.30.0/components/prism-rescript.min.js"
set "PRISM_URL_5=https://cdn.jsdelivr.net/combine/npm/prismjs@1.30.0/components/prism-rest.min.js,npm/prismjs@1.30.0/components/prism-rip.min.js,npm/prismjs@1.30.0/components/prism-roboconf.min.js,npm/prismjs@1.30.0/components/prism-robotframework.min.js,npm/prismjs@1.30.0/components/prism-rust.min.js,npm/prismjs@1.30.0/components/prism-sas.min.js,npm/prismjs@1.30.0/components/prism-sass.min.js,npm/prismjs@1.30.0/components/prism-shell-session.min.js,npm/prismjs@1.30.0/components/prism-smali.min.js,npm/prismjs@1.30.0/components/prism-smalltalk.min.js,npm/prismjs@1.30.0/components/prism-smarty.min.js,npm/prismjs@1.30.0/components/prism-sml.min.js,npm/prismjs@1.30.0/components/prism-solidity.min.js,npm/prismjs@1.30.0/components/prism-solution-file.min.js,npm/prismjs@1.30.0/components/prism-soy.min.js,npm/prismjs@1.30.0/components/prism-turtle.min.js,npm/prismjs@1.30.0/components/prism-sparql.min.js,npm/prismjs@1.30.0/components/prism-splunk-spl.min.js,npm/prismjs@1.30.0/components/prism-sqf.min.js,npm/prismjs@1.30.0/components/prism-squirrel.min.js,npm/prismjs@1.30.0/components/prism-stan.min.js,npm/prismjs@1.30.0/components/prism-stata.min.js,npm/prismjs@1.30.0/components/prism-iecst.min.js,npm/prismjs@1.30.0/components/prism-supercollider.min.js,npm/prismjs@1.30.0/components/prism-swift.min.js,npm/prismjs@1.30.0/components/prism-systemd.min.js,npm/prismjs@1.30.0/components/prism-t4-templating.min.js,npm/prismjs@1.30.0/components/prism-t4-cs.min.js,npm/prismjs@1.30.0/components/prism-vbnet.min.js,npm/prismjs@1.30.0/components/prism-t4-vb.min.js,npm/prismjs@1.30.0/components/prism-tap.min.js,npm/prismjs@1.30.0/components/prism-tcl.min.js,npm/prismjs@1.30.0/components/prism-tt2.min.js,npm/prismjs@1.30.0/components/prism-toml.min.js,npm/prismjs@1.30.0/components/prism-tremor.min.js,npm/prismjs@1.30.0/components/prism-typoscript.min.js,npm/prismjs@1.30.0/components/prism-unrealscript.min.js,npm/prismjs@1.30.0/components/prism-uorazor.min.js,npm/prismjs@1.30.0/components/prism-v.min.js,npm/prismjs@1.30.0/components/prism-vala.min.js,npm/prismjs@1.30.0/components/prism-velocity.min.js,npm/prismjs@1.30.0/components/prism-verilog.min.js,npm/prismjs@1.30.0/components/prism-vhdl.min.js,npm/prismjs@1.30.0/components/prism-vim.min.js,npm/prismjs@1.30.0/components/prism-visual-basic.min.js,npm/prismjs@1.30.0/components/prism-warpscript.min.js,npm/prismjs@1.30.0/components/prism-wasm.min.js,npm/prismjs@1.30.0/components/prism-web-idl.min.js,npm/prismjs@1.30.0/components/prism-wgsl.min.js,npm/prismjs@1.30.0/components/prism-wiki.min.js,npm/prismjs@1.30.0/components/prism-wolfram.min.js,npm/prismjs@1.30.0/components/prism-wren.min.js,npm/prismjs@1.30.0/components/prism-xeora.min.js,npm/prismjs@1.30.0/components/prism-xml-doc.min.js,npm/prismjs@1.30.0/components/prism-xojo.min.js,npm/prismjs@1.30.0/components/prism-xquery.min.js,npm/prismjs@1.30.0/components/prism-yang.min.js,npm/prismjs@1.30.0/components/prism-zig.min.js"
set "PRISM_SHA=f6d4353f30eaaf2d7830b077f15b7f7ad57f7a430a2320c2bfca177669f5277c"
set "MODELO_ARQ=nomic-embed-text-v2-moe.f16.gguf"
set "MODELO_URL=https://huggingface.co/nomic-ai/nomic-embed-text-v2-moe-GGUF/resolve/main/nomic-embed-text-v2-moe.f16.gguf"
set "MODELO_SHA=a5db3381f2e514d3490a3a31fe70eb1a65e95016c85c6c2c23223b810806594f"

rem ── Nada do Python do computador entra: nem variável de ambiente dele, nem a configuração do pip ──
set "PYTHONHOME="
set "PYTHONPATH="
set "PYTHONNOUSERSITE=1"
set "PIP_CONFIG_FILE=nul"
set "PIP_DISABLE_PIP_VERSION_CHECK=1"
set "PIP_NO_INPUT=1"

rem Confere as versões de um requirements: imprime o que falta ou difere (nome==versão) e sai com a contagem.
rem Sem segundo argumento, olha o Python portátil; com ele, só aquela pasta (Program\Dependencies).
set "CHECA=import sys,importlib.metadata as m;L=[x.split('#')[0].strip() for x in open(sys.argv[1],encoding='utf-8')];R=[x.split('==') for x in L if x and not x.startswith('-')];P=sys.argv[2:] or sys.path;F=[n+'=='+v for n,v in R if not any(d.version==v for d in m.distributions(name=n,path=P))];print(' '.join(F));sys.exit(len(F))"

:menu
cls
echo.
echo   Mapa do código · instalador
echo   %RAIZ%
echo.
echo   Escolha uma opção e pressione Enter:
echo.
echo     1 · Instalar o programa
echo     2 · Atualizar
echo     3 · Verificar a instalação
echo     4 · Remover
echo     5 · Sair
echo.
set "OPCAO="
set /p "OPCAO=  > "
if "%OPCAO%"=="1" goto :op_instalar
if "%OPCAO%"=="2" goto :op_atualizar
if "%OPCAO%"=="3" goto :op_verificar
if "%OPCAO%"=="4" goto :op_remover
if "%OPCAO%"=="5" exit /b 0
goto :menu


rem ════════════════════════════ 1 · Instalar ════════════════════════════
:op_instalar
cls
echo.
echo   Mapa do código · instalar
echo   Pasta de instalação: %RAIZ%
echo.
call :espaco_livre || goto :fim_opcao
call :instalar_tudo
goto :fim_opcao


rem ════════════════════════════ 2 · Atualizar ════════════════════════════
:op_atualizar
cls
echo.
echo   Mapa do código · atualizar
echo   Confere cada item contra a versão e o hash fixados e reinstala só o que difere.
echo   O código do programa não é baixado: atualizar o código é com você.
echo   A configuração em Program\Internal\config\ não é tocada.
echo.
set "RESP="
set /p "RESP=  Quer uma cópia de segurança da configuração antes? [s/n] "
if /i not "%RESP%"=="s" goto :atualizar_segue
call :data_de_hoje
if exist "%PROG%\Internal\config\" (
    xcopy "%PROG%\Internal\config" "%PROG%\Internal\config-copia-%HOJE%\" /e /i /y /q >nul
    echo   ✔ Cópia em Program\Internal\config-copia-%HOJE%\
) else (
    echo   · Não há configuração para copiar.
)
:atualizar_segue
echo.
call :instalar_tudo
goto :fim_opcao


rem ════════════════════════════ 3 · Verificar ════════════════════════════
:op_verificar
cls
echo.
echo   Mapa do código · verificar   ^(nada é mudado^)
echo.
if not exist "%PY%" (
    echo   ✖ Python próprio: não está instalado
    echo   ✖ Bibliotecas: sem o Python próprio, não dá para conferir
    goto :verificar_arquivos
)
"%PY%" -c "import sys;print('%%d.%%d.%%d' %% sys.version_info[:3])" > "%TEMP%\mdc-versao.txt" 2>nul
set "VERSAO="
set /p VERSAO=<"%TEMP%\mdc-versao.txt"
echo   ✔ Python próprio: %VERSAO%
call :conferir_bibliotecas
if "%TUDO_PRESENTE%"=="1" (
    echo   ✔ Bibliotecas: todas presentes
) else (
    echo   ✖ Bibliotecas: faltam ou diferem — %FALTA_RT% %FALTA_DEPS%
)
:verificar_arquivos
call :verificar_um "%LIBS%\d3.min.js" %D3_SHA% "D3"
call :verificar_um "%LIBS%\marked.min.js" %MARKED_SHA% "Marked"
call :verificar_um "%LIBS%\prism.js" %PRISM_SHA% "Prism · JS"
call :verificar_um "%LIBS%\prism.css" %PRISMCSS_SHA% "Prism · CSS"
echo   … Modelo V2: conferindo o hash de 913 MB, leva alguns segundos
call :verificar_um "%MODELOS%\%MODELO_ARQ%" %MODELO_SHA% "Modelo V2"
if exist "%LANCADOR%" (echo   ✔ Mapa do código.exe: presente) else (echo   ✖ Mapa do código.exe: não está na pasta)
if not exist "%MODELOS%\nomic-embed-text-v1\" goto :verificar_fim
echo   ! Modelo V1 antigo: ainda existe ^(Program\External\ai-models\embeddings\nomic-embed-text-v1\^)
set "RESP="
set /p "RESP=    Apagar o modelo V1 agora? O programa não o usa mais. [s/n] "
if /i not "%RESP%"=="s" goto :verificar_fim
rd /s /q "%MODELOS%\nomic-embed-text-v1"
echo     ✔ Modelo V1 apagado.
:verificar_fim
echo   · Python do computador: não é usado nem alterado
goto :fim_opcao


rem ════════════════════════════ 4 · Remover ════════════════════════════
:op_remover
cls
echo.
echo   Mapa do código · remover
echo.
echo   Vai sair:
echo     Program\External\          o Python próprio, as bibliotecas da tela e o modelo
echo     Program\Dependencies\      as bibliotecas instaladas com --target
echo     Program\Internal\cache\
echo     Program\Internal\logs\
echo.
echo   Não sai: o código ^(Program\Code\, Program\Assets\, Program\Idiomas\^), que é do repositório.
echo   As configurações ^(Program\Internal\config\^) só saem se você confirmar em separado, logo depois.
echo.
set "RESP="
set /p "RESP=  Digite sim para remover: "
if /i not "%RESP%"=="sim" (
    echo   Nada foi removido.
    goto :fim_opcao
)
if exist "%PROG%\External\" rd /s /q "%PROG%\External"
if exist "%PROG%\Dependencies\" rd /s /q "%PROG%\Dependencies"
if exist "%PROG%\Internal\cache\" rd /s /q "%PROG%\Internal\cache"
if exist "%PROG%\Internal\logs\" rd /s /q "%PROG%\Internal\logs"
echo   ✔ Removido.
echo.
set "RESP="
set /p "RESP=  Remover também as configurações (Program\Internal\config\)? Digite sim para remover: "
if /i not "%RESP%"=="sim" (
    echo   ✔ Configurações mantidas.
    goto :fim_opcao
)
if exist "%PROG%\Internal\config\" rd /s /q "%PROG%\Internal\config"
echo   ✔ Configurações removidas.
goto :fim_opcao


:fim_opcao
echo.
pause
goto :menu


rem ════════════════════════════ As etapas ════════════════════════════

rem Instalar e Atualizar usam as mesmas etapas: cada uma pula o que já está certo.
:instalar_tudo
set "ERROS=0"
call :etapa_python || goto :instalar_tudo_fim
call :etapa_pip || goto :instalar_tudo_fim
call :etapa_bibliotecas || set /a ERROS+=1
call :baixar "%D3_URL%" "%LIBS%\d3.min.js" %D3_SHA% "D3" || set /a ERROS+=1
call :baixar "%MARKED_URL%" "%LIBS%\marked.min.js" %MARKED_SHA% "Marked" || set /a ERROS+=1
call :baixar "%PRISMCSS_URL%" "%LIBS%\prism.css" %PRISMCSS_SHA% "Prism · CSS" || set /a ERROS+=1
call :etapa_prism || set /a ERROS+=1
call :baixar "%MODELO_URL%" "%MODELOS%\%MODELO_ARQ%" %MODELO_SHA% "Modelo V2 · 913 MB" progresso || set /a ERROS+=1
call :etapa_lancador || set /a ERROS+=1
echo.
if "%ERROS%"=="0" (
    echo   ✔ Pronto. Abra pelo «Mapa do código.exe», na pasta do programa.
) else (
    echo   ! %ERROS% item^(ns^) não terminou. Escolha a mesma opção de novo: o que já está certo é pulado.
)
echo   Sem mexer no Python do computador.
exit /b 0
:instalar_tudo_fim
echo.
echo   ✖ Parou: sem o Python próprio, o resto não instala. Escolha a mesma opção de novo.
exit /b 1


rem Precisa de ~2,2 GB livres (ou ~1,3 GB se o modelo já está lá). Para antes de baixar qualquer coisa.
:espaco_livre
set "LIVRE="
for /f "tokens=3" %%a in ('dir /-c "%RAIZ%" 2^>nul') do set "LIVRE=%%a"
set "LIVRE_MB=%LIVRE:~0,-6%"
if "%LIVRE_MB%"=="" set "LIVRE_MB=0"
set "PRECISA_MB=2200"
if exist "%MODELOS%\%MODELO_ARQ%" set "PRECISA_MB=1300"
if %LIVRE_MB% LSS %PRECISA_MB% (
    echo   ✖ Espaço livre: %LIVRE_MB% MB — precisa de %PRECISA_MB% MB. Nada foi baixado.
    exit /b 1
)
echo   ✔ Espaço livre: %LIVRE_MB% MB ^(precisa de %PRECISA_MB% MB^).
exit /b 0


rem O Python portátil (o «Windows embeddable package» do python.org), aberto em Program\External\Runtime\.
:etapa_python
if not exist "%PY%" goto :python_baixar
"%PY%" -c "import sys;sys.exit(sys.version_info[:3]!=(3,11,9))" >nul 2>&1
if errorlevel 1 goto :python_baixar
echo   ✔ Python próprio: já instalado
goto :python_pth
:python_baixar
call :baixar "%PY_URL%" "%CACHE%\python-3.11.9-embed-amd64.zip" %PY_SHA% "Python próprio · 3.11.9" || exit /b 1
if exist "%RT%\" rd /s /q "%RT%"
mkdir "%RT%"
"%TAR%" -xf "%CACHE%\python-3.11.9-embed-amd64.zip" -C "%RT%"
if errorlevel 1 (
    echo   ✖ Python próprio: não deu para abrir o .zip
    exit /b 1
)
echo   ✔ Python próprio: aberto em Program\External\Runtime\
:python_pth
rem O python311._pth com «import site» e Lib\site-packages: é o que deixa o pip instalar dentro do Runtime.
(
    echo python311.zip
    echo .
    echo Lib\site-packages
    echo import site
) > "%RT%\python311._pth"
exit /b 0


rem O pip do Python portátil, pelo get-pip.py da PyPA.
:etapa_pip
"%PY%" -m pip --version >nul 2>&1
if not errorlevel 1 (
    echo   ✔ pip: já instalado
    exit /b 0
)
if not exist "%CACHE%\" mkdir "%CACHE%"
"%CURL%" -fsSL --retry 3 -o "%CACHE%\get-pip.py" "%GETPIP_URL%"
if errorlevel 1 (
    echo   ✖ pip: não deu para baixar o get-pip.py
    exit /b 1
)
"%PY%" "%CACHE%\get-pip.py" --no-warn-script-location -q
if errorlevel 1 (
    echo   ✖ pip: não instalou
    exit /b 1
)
echo   ✔ pip: instalado no Python próprio
exit /b 0


rem As bibliotecas dos dois requirements: as do requirements.txt no Python portátil; as do
rem requirements-dependencies.txt em Program\Dependencies\ (--target --no-deps). Só reinstala o que falta ou difere.
:etapa_bibliotecas
call :conferir_bibliotecas
if "%TUDO_PRESENTE%"=="1" (
    echo   ✔ Bibliotecas: todas presentes, nas versões fixadas
    exit /b 0
)
set "ERRO_LIB=0"
if not defined FALTA_RT goto :bibliotecas_deps
echo   … Bibliotecas do Python próprio: %FALTA_RT%
"%PY%" -m pip install --no-warn-script-location --progress-bar on -r "%REQ%"
if errorlevel 1 set "ERRO_LIB=1"
:bibliotecas_deps
if not defined FALTA_DEPS goto :bibliotecas_fim
echo   … Bibliotecas em Program\Dependencies\: %FALTA_DEPS%
"%PY%" -m pip install --no-warn-script-location --progress-bar on --target "%DEPS%" --no-deps --upgrade -r "%REQ_DEPS%"
if errorlevel 1 set "ERRO_LIB=1"
:bibliotecas_fim
call :conferir_bibliotecas
if "%ERRO_LIB%%TUDO_PRESENTE%"=="01" (
    echo   ✔ Bibliotecas instaladas dentro da pasta.
    exit /b 0
)
echo   ✖ Bibliotecas: ainda faltam — %FALTA_RT% %FALTA_DEPS%
exit /b 1

:conferir_bibliotecas
call :escrever_requirements
set "FALTA_RT="
set "FALTA_DEPS="
set "TUDO_PRESENTE=1"
"%PY%" -c "%CHECA%" "%REQ%" > "%TEMP%\mdc-falta.txt" 2>nul
if errorlevel 1 set "TUDO_PRESENTE=0"
set /p FALTA_RT=<"%TEMP%\mdc-falta.txt"
"%PY%" -c "%CHECA%" "%REQ_DEPS%" "%DEPS%" > "%TEMP%\mdc-falta.txt" 2>nul
if errorlevel 1 set "TUDO_PRESENTE=0"
set /p FALTA_DEPS=<"%TEMP%\mdc-falta.txt"
del /q "%TEMP%\mdc-falta.txt" >nul 2>&1
rem Python que falhou sem dizer o quê (sem pip, por exemplo) conta como «falta».
if "%TUDO_PRESENTE%"=="0" if not defined FALTA_RT if not defined FALTA_DEPS set "FALTA_RT=não deu para conferir"
exit /b 0


rem As duas listas de bibliotecas, com versão fixa (AMF § 6.11; D32, D48, D61), escritas no %TEMP% a cada uso.
rem REQ → o Python portátil (Program\External\Runtime\). REQ_DEPS → Program\Dependencies\ (--target --no-deps:
rem toda dependência fixada à mão). llama-cpp-python 0.3.36, não 0.3.38: as mais novas param com «instrução
rem ilegal» num processador sem AVX-512 (conferido em 2026-11-29). O numpy mora no REQ, não no REQ_DEPS.
:escrever_requirements
(
    echo pywebview==6.1
    echo pywin32==312
    echo numpy==2.4.6
    echo openai==2.8.1
    echo tiktoken==0.12.0
) > "%REQ%"
(
    echo tree-sitter==0.26.0
    echo tree-sitter-language-pack==0.13.0
    echo tree-sitter-c-sharp==0.23.5
    echo tree-sitter-embedded-template==0.25.0
    echo tree-sitter-yaml==0.7.2
    echo --extra-index-url https://abetlen.github.io/llama-cpp-python/whl/cpu
    echo --only-binary=:all:
    echo llama-cpp-python==0.3.36
    echo jinja2==3.1.6
    echo MarkupSafe==3.0.4
    echo diskcache==5.6.3
    echo typing-extensions==4.16.0
) > "%REQ_DEPS%"
exit /b 0


rem O prism.js: as cinco partes do jsDelivr, emendadas na ordem, e o SHA-256 do arquivo inteiro conferido.
:etapa_prism
if not exist "%LIBS%\prism.js" goto :prism_baixar
call :confere "%LIBS%\prism.js" %PRISM_SHA%
if errorlevel 1 goto :prism_baixar
echo   ✔ Prism · JS: já instalado, conferido
exit /b 0
:prism_baixar
if not exist "%CACHE%\" mkdir "%CACHE%"
if not exist "%LIBS%\" mkdir "%LIBS%"
echo   … Prism · JS: baixando de cdn.jsdelivr.net, em 5 partes
(echo.)> "%CACHE%\quebra.txt"
for %%n in (1 2 3 4 5) do (
    call "%CURL%" -fsSL --retry 3 -o "%CACHE%\prism-parte-%%n.js" "%%PRISM_URL_%%n%%"
    if errorlevel 1 (
        echo   ✖ Prism · JS: a parte %%n não baixou
        exit /b 1
    )
)
copy /b "%CACHE%\prism-parte-1.js"+"%CACHE%\quebra.txt"+"%CACHE%\prism-parte-2.js"+"%CACHE%\quebra.txt"+"%CACHE%\prism-parte-3.js"+"%CACHE%\quebra.txt"+"%CACHE%\prism-parte-4.js"+"%CACHE%\quebra.txt"+"%CACHE%\prism-parte-5.js"+"%CACHE%\quebra.txt" "%CACHE%\prism.js" >nul
del /q "%CACHE%\prism-parte-*.js" "%CACHE%\quebra.txt" >nul 2>&1
call :confere "%CACHE%\prism.js" %PRISM_SHA%
if errorlevel 1 (
    del /f /q "%CACHE%\prism.js" >nul 2>&1
    echo   ✖ Prism · JS: o arquivo baixado não confere com o SHA-256 fixado — foi apagado.
    exit /b 1
)
move /y "%CACHE%\prism.js" "%LIBS%\prism.js" >nul
echo   ✔ Prism · JS: baixado e conferido
exit /b 0


rem O lançador «Mapa do código.exe» vem pronto no repositório: aqui só se confere que ele e o .pyw estão lá.
:etapa_lancador
if not exist "%PROG%\Code\Mapa do código.pyw" (
    echo   ✖ Falta o Program\Code\Mapa do código.pyw — é ele que o programa abre.
    exit /b 1
)
if not exist "%LANCADOR%" (
    echo   ✖ Falta o «Mapa do código.exe» na pasta %RAIZ% — é por ele que o programa abre.
    exit /b 1
)
echo   ✔ Mapa do código.exe: na pasta, pronto para abrir.
exit /b 0


rem ════════════════════════════ Ferramentas ════════════════════════════

rem :baixar <endereço> <destino> <sha256> <rótulo> [progresso]
rem Já existe com o hash certo: pula. Falhou: repete, continuando de onde parou (o .baixando fica).
rem Hash não bate: apaga só aquele arquivo e avisa.
:baixar
set "B_URL=%~1"
set "B_DEST=%~2"
set "B_SHA=%~3"
set "B_ROT=%~4"
set "B_PROG=-sS"
if "%~5"=="progresso" set "B_PROG=-#"
if not exist "%B_DEST%" goto :baixar_vai
call :confere "%B_DEST%" %B_SHA%
if not errorlevel 1 (
    echo   ✔ %B_ROT%: já instalado, conferido
    exit /b 0
)
echo   ! %B_ROT%: o arquivo que está lá não confere — baixando de novo
del /f /q "%B_DEST%" >nul 2>&1
:baixar_vai
for %%D in ("%B_DEST%") do if not exist "%%~dpD" mkdir "%%~dpD"
for /f "tokens=2 delims=/" %%h in ("%B_URL%") do set "B_HOST=%%h"
echo   … %B_ROT%: baixando de %B_HOST%
set "B_TENTATIVA=0"
:baixar_tenta
set /a B_TENTATIVA+=1
"%CURL%" -fL %B_PROG% --retry 3 --retry-delay 3 -C - -o "%B_DEST%.baixando" "%B_URL%"
if not errorlevel 1 goto :baixar_confere
if %B_TENTATIVA% GEQ 3 (
    echo   ✖ %B_ROT%: o download falhou. O que já veio fica guardado — escolha a mesma opção de novo para continuar.
    exit /b 1
)
echo     o download falhou — tentando de novo, sem apagar o que já veio
goto :baixar_tenta
:baixar_confere
call :confere "%B_DEST%.baixando" %B_SHA%
if errorlevel 1 (
    del /f /q "%B_DEST%.baixando" >nul 2>&1
    echo   ✖ %B_ROT%: o arquivo baixado não confere com o SHA-256 fixado — foi apagado.
    exit /b 1
)
move /y "%B_DEST%.baixando" "%B_DEST%" >nul
echo   ✔ %B_ROT%: baixado e conferido
exit /b 0

rem :confere <arquivo> <sha256> — errorlevel 0 se o SHA-256 do arquivo é o esperado.
:confere
certutil -hashfile "%~1" SHA256 2>nul | findstr /i /c:"%~2" >nul
exit /b %errorlevel%

rem :verificar_um <arquivo> <sha256> <rótulo> — uma linha do «Verificar», sem mudar nada.
:verificar_um
if not exist "%~1" (
    echo   ✖ %~3: não está instalado
    exit /b 0
)
call :confere "%~1" %~2
if errorlevel 1 (
    echo   ✖ %~3: o hash não confere
) else (
    echo   ✔ %~3: hash confere
)
exit /b 0

rem A data de hoje, AAAA-MM-DD, para o nome da cópia de segurança.
:data_de_hoje
set "HOJE="
if exist "%PY%" (
    "%PY%" -c "import datetime;print(datetime.date.today())" > "%TEMP%\mdc-data.txt" 2>nul
    set /p HOJE=<"%TEMP%\mdc-data.txt"
    del /q "%TEMP%\mdc-data.txt" >nul 2>&1
)
if "%HOJE%"=="" set "HOJE=%RANDOM%"
exit /b 0
