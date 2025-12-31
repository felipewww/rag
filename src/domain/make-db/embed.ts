import { prepare } from "@/domain/make-db/prepare";
import { OllamaEmbeddings } from "@langchain/ollama";
import { QdrantVectorStore } from "@langchain/qdrant";
import { QdrantClient } from "@qdrant/js-client-rest"; // Cliente oficial para criar a collection
import { Document } from "@langchain/core/documents";

export async function embed() {
    const COLLECTION_NAME = "meus_documentos_medicos";
    const QDRANT_URL = "http://localhost:6333";

    // 1. Configuração Inicial
    console.log("1. Conectando ao Qdrant e preparando Collection...");
    const client = new QdrantClient({ url: QDRANT_URL });

    // Verifica se a coleção existe. Se não, CRIA MANUALMENTE com o tamanho certo (768 para Nomic)
    const collections = await client.getCollections();
    const collectionExists = collections.collections.some((c) => c.name === COLLECTION_NAME);

    if (!collectionExists) {
        console.log(`   -> Criando coleção '${COLLECTION_NAME}'...`);
        await client.createCollection(COLLECTION_NAME, {
            vectors: {
                size: 768, // IMPORTANTE: nomic-embed-text gera vetores de tamanho 768
                distance: 'Cosine',
            },
        });
    } else {
        console.log(`   -> Coleção '${COLLECTION_NAME}' já existe. Usando ela.`);
    }

    // 2. Inicializa o VectorStore (já conectado)
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: "http://localhost:11434",
    });

    const vectorStore = await QdrantVectorStore.fromExistingCollection(embeddings, {
        url: QDRANT_URL,
        collectionName: COLLECTION_NAME,
    });

    // 3. Preparação dos Dados
    console.log("2. Carregando dados do JSON...");
    const docs = prepare();
    console.log(`   -> ${docs.length} documentos encontrados.`);

    const chunkSize = 100;
    const pages = Math.ceil(docs.length / chunkSize);
    let offset = 0;
    let page = 1;

    // 4. Loop de Ingestão
    console.log("3. Iniciando ingestão em lote...");

    while (page <= pages) {
        const currentSliceEnd = Math.min(chunkSize * page, docs.length);

        // --- A CORREÇÃO ESTÁ AQUI ---
        // Pegamos o slice e RECRIAMOS os documentos sem passar o 'id'
        const rawBatch = docs.slice(offset, currentSliceEnd);

        const batchParaQdrant = rawBatch.map(doc => {
            return new Document({
                pageContent: doc.pageContent,
                metadata: doc.metadata
                // NÃO passamos 'id'. O Qdrant vai gerar um UUID automático válido.
                // Seu ID original ("1279494") continua salvo em 'metadata.source'.
            });
        });

        console.log(`   -> Processando Página ${page}/${pages} (Docs ${offset} até ${currentSliceEnd})...`);

        // Enviamos o lote limpo
        await vectorStore.addDocuments(batchParaQdrant);

        offset = currentSliceEnd;
        page++;
    }

    console.log("Sucesso! Todos os documentos foram indexados.");
}
