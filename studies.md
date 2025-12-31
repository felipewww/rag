## Prepara data
- Primeiro, processar o arquivo e unir CONTEXTS com LABELS, pois o padrão é 3 frases e CONTEXTS terão 3 labels
- colocar os MESHES como keywords

## Ollama
- o Ollama atualiza constantemente as libs e pode dar conflito de versão, por isso usar "--legacy-peer-deps"

```
npm install langchain @langchain/ollama @langchain/community @langchain/core hnswlib-node --legacy-peer-deps
```

- Também precisamos instalar a lib que vai fazer o embed 

```
ollama pull nomic-embed-text
```

## nomic-embed-text
Para o computador, texto não existe, apenas números.
O Embedding Model é o tradutor que lê uma frase (ex: "Paciente com diabetes") e a transforma em uma lista de coordenadas numéricas (ex: [0.1, -0.5, 0.9...]). Se dois textos falam sobre o mesmo assunto, esses números ficam matematicamente próximos.

- Por que nomic-embed-text?
- Ele é atualmente o "rei" do custo-benefício para uso local.
- Contexto Longo: Ele aceita até 8192 tokens de entrada (muitos modelos antigos aceitavam só 512). Isso é vital para seus textos médicos longos.
- Tamanho Pequeno: Ele é leve, roda rápido no Ollama.
- Qualidade: Ele pontua muito alto no MTEB Leaderboard (o ranking mundial de qualidade de embeddings), superando até modelos pagos da OpenAI em algumas tarefas.

#### Existem melhores?
- Localmente: O mxbai-embed-large é um concorrente forte e muito popular agora, talvez um pouco melhor em precisão, mas similar. O bge-m3 é excelente para multilinguagem (se tiver inglês misturado com chinês/português, etc), mas é mais pesado.
- Na Nuvem (Pagos): Os modelos da OpenAI (text-embedding-3-large) ou da Cohere geralmente são superiores, mas exigem envio de dados para fora (privacidade) e custo.


## HNSWLib vs. Qdrant

A analogia é perfeita. HNSWLib está para o SQLite assim como Qdrant está para o PostgreSQL.
   
#### HNSWLib:
- É uma biblioteca, não um servidor.
- Ela roda dentro da memória RAM do seu processo Node.js.
- Vantagem: Zero configuração. É só um arquivo no disco que o script carrega.
- Problema (importante para você): Se seus JSONs forem realmente gigantes (gigabytes de texto), o HNSWLib vai tentar carregar tudo na sua memória RAM. O Node vai estourar e dar erro de memória. Ele não lida bem com escala massiva.

#### Qdrant (ou Chroma/Weaviate/Pinecone):

- São bancos de dados de vetores reais (servidores).
- Eles gerenciam disco e memória de forma inteligente.
- Você roda eles num container Docker separado.

### É fácil migrar?
Extremamente fácil. Essa é a magia do LangChain.
O LangChain cria uma "camada de abstração". O código que escrevemos:
vectorStore.fromDocuments(docs, embeddings)
É praticamente o mesmo. Se você mudar para Qdrant, você só troca a importação (import { QdrantVectorStore }...) e passa a URL do banco em vez do caminho da pasta. Você não precisa reescrever a lógica de preparação de dados nem a lógica de perguntas.

### LangChain

Pense nele como um Adaptador Universal.
1. O que ele é?
   Sem o LangChain, cada ferramenta fala uma "língua" diferente:
   O Ollama espera um pedido HTTP JSON específico.
   A OpenAI espera outro formato.
   O Qdrant tem uma API específica para salvar dados.
   O HNSWLib tem comandos totalmente diferentes do Qdrant.
   O LangChain padroniza tudo isso. Ele cria uma camada única. Você aprende os comandos do LangChain (ex: .similaritySearch()) e eles funcionam igualzinho, não importa se por trás está rodando Ollama, OpenAI, Qdrant ou um arquivo de texto.
2. Ele facilita conectar com Ollama?
   Muito.
   Sem LangChain, você teria que escrever código para fazer requisições HTTP (fetch), tratar erros de rede, esperar o JSON voltar, limpar o texto, etc.
   Com LangChain, é só isso:

```
import { Ollama } from "@langchain/ollama";
const modelo = new Ollama({ model: "llama3" });
const resposta = await modelo.invoke("Olá!");
```

### Dificuldades encontradas

- o Ollama demora muito para fazer o embed via CPU
