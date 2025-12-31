import { prepare } from "@/domain/make-db/prepare";
import { Document } from "@langchain/core/documents";
import {QdrantConnection} from "@/data/qdrant-connection";
import {LogLoading} from "@/utils/log-loading";

export class Embed {
    private qdrantConnection: QdrantConnection;
    private loader = new LogLoading()

    async execute() {
        this.loader.show();
        await this.init();

        this.loader.stepText = 'Carregando dados do JSON...'
        const docs = prepare();
        this.loader.stepText = `${docs.length} documentos encontrados.`

        const chunkSize = 100;
        const pages = Math.ceil(docs.length / chunkSize);
        let offset = 0;
        let page = 1;

        while (page <= pages) {
            const currentSliceEnd = Math.min(chunkSize * page, docs.length);

            // Recriar doc sem o "ID". Deixar o ID para o Qdrant
            const rawBatch = docs.slice(offset, currentSliceEnd);
            const batchParaQdrant = rawBatch.map(doc => {
                return new Document({
                    pageContent: doc.pageContent,
                    metadata: doc.metadata
                });
            });

            this.loader.stepText = `Processando Página ${page}/${pages} (Docs ${offset} até ${currentSliceEnd})...`

            await this.qdrantConnection.vectorStore.addDocuments(batchParaQdrant);

            offset = currentSliceEnd;
            page++;
        }

        this.loader.end();
        console.log("Sucesso! Todos os documentos foram indexados.".green.bold);
    }

    private async init() {
        this.qdrantConnection = new QdrantConnection()
        await this.qdrantConnection.init()
        await this.qdrantConnection.createCollection();
    }
}
