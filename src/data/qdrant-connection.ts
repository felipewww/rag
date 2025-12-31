import {OllamaEmbeddings} from "@langchain/ollama";
import {QdrantVectorStore} from "@langchain/qdrant";
import {QdrantClient} from "@qdrant/js-client-rest";

export class QdrantConnection {
    private QDRANT_URL = process.env.QDRANT_URL;
    private COLLECTION_NAME = process.env.QDRANT_COLLECTION_NAME

    vectorStore: QdrantVectorStore;

    embeddings = new OllamaEmbeddings({
        model: process.env.OLLAMA_MODEL,
        baseUrl: process.env.OLLAMA_HOST,
    });

    client = new QdrantClient({ url: this.QDRANT_URL });

    async init() {
        this.vectorStore = await QdrantVectorStore.fromExistingCollection(this.embeddings, {
            url: this.QDRANT_URL,
            collectionName: this.COLLECTION_NAME,
        });
    }

    async createCollection() {
        const collections = await this.client.getCollections();
        const collectionExists = collections.collections.some((c) => c.name === this.COLLECTION_NAME);

        if (!collectionExists) {
            await this.client.createCollection(this.COLLECTION_NAME, {
                vectors: {
                    size: 768,
                    distance: 'Cosine',
                },
            });
        }
    }
}
