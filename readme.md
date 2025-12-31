## Rag dados médicos

Este projeto consiste em utilizar o LLM Ollama 3 integrado com QDRANT via Langchain
para criar um chatbot baseado em documentos de análises clínicas

## Instalando o projeto

### Lembre-se de copiar o arquivo .env.example para .env

Instalar a aplicação (Node 22+)
```
npm install
```

Instalar Ollama e lib de embed
```
curl -fsSL https://ollama.com/install.sh | sh
```

```
ollama pull nomic-embed-text
```

Executar o QDRANT via Docker
```
docker compose up
```

### Fonte de dados
Os dados foram retirados do github (https://github.com/pubmedqa/pubmedqa?tab=readme-ov-file) e podem ser baixados no link https://drive.google.com/file/d/1RsGLINVce-0GsDkCLDuLZmoLuzfmoCuQ/view

Colar no caminho data/ori_pqau.json que está ignorado pois o arquivo é muito grande.

### Criar a base QDrant

Dependendo da configuração do computador, pode levar até 5 horas para criar a base local

```
npm run make
```

### Perguntar
```
npm run q
```
