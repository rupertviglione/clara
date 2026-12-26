# Clara Studio

Site institucional do **Clara Studio** (`clarastudio.pt`).  
Presença digital focada em clareza, desempenho e credibilidade.

Este projecto evita frameworks e dependências desnecessárias.  
O objectivo é controlo total sobre código, performance e mensagem.

---

## O que é

Um site estático desenvolvido em **HTML5 semântico, CSS e JavaScript puro**, publicado via GitHub Pages para apresentar os serviços, o método e os trabalhos do Clara Studio:

- websites rápidos e presença digital à medida
- lojas online com backoffice dedicado
- aplicações web e automação com IA

---

## Princípios

- **Clareza antes de estética**
- **Performance antes de efeitos**
- **Código simples, legível e durável**
- **Semântica e acessibilidade como base**
- **Manutenção fácil a longo prazo**

---

## Stack técnica

- HTML5 semântico
- CSS único (`assets/styles.css`)
- JavaScript vanilla (`assets/app.js`)
- Sem frameworks nem build steps obrigatórios
- Servidor estático local zero-dependências (`server.js`) apenas para pré-visualização

---

## Estrutura

```text
/
├── index.html                        # Página inicial (proposta de valor, formatos e casos de estudo)
├── 404.html                          # Página de erro 404 personalizada (GitHub Pages)
├── presenca-digital/index.html       # Serviços, formatos de trabalho, antes/depois e FAQ
├── metodo/index.html                 # Processo de trabalho em 6 etapas
├── trabalhos/
│   ├── index.html                    # Portefólio completo e casos de estudo
│   └── levett/depois-preview.html    # Protótipo interactivo Levett & Quinn
├── contacto/index.html               # Página dedicada de contacto e formulário inline
├── assets/
│   ├── styles.css                    # Folha de estilos editorial (modo claro e escuro)
│   ├── app.js                        # Interacções, modais acessíveis, validação e tema
│   └── media/                        # Imagens optimizadas (AVIF, WebP, JPG)
├── CNAME                             # Domínio personalizado (clarastudio.pt)
├── robots.txt                        # Directivas para motores de busca
├── sitemap.xml                       # Mapa do site
└── server.js                         # Servidor estático local (porta 3000)
```
