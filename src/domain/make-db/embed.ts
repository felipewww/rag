import {prepare} from "@/domain/make-db/prepare";
import {OllamaEmbeddings} from "@langchain/ollama";
import {HNSWLib} from "@langchain/community/vectorstores/hnswlib";

export async function embed() {
    let vectorStore: HNSWLib;

    console.log("1. Carregando e preparando dados...");
    const docs = prepare();
    console.log(`   -> ${docs.length} documentos preparados.`);

    const chunkSize = 100;

    const pages = docs.length / chunkSize;

    console.log(`2. Inicializando modelo de Embeddings (Ollama) - ${pages} páginas`);
    // Esse é o cara que transforma texto em numeros
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text", // O modelo que baixamos
        baseUrl: "http://localhost:11434", // Porta padrão do Ollama
    });

    const VECTOR_DB_PATH = 'data/vectors-db'

    let offset = 0;
    let page = 1;
    while (page < pages) {
        let limit = chunkSize * page;

        console.log("3. Criando Vetores e Salvando no Disco...");
        // console.log("   (Isso pode demorar um pouco dependendo da sua máquina)...");

        const selectedDocs = docs.slice(
            offset,
            limit,
        );

        offset = limit + 1

        // Cria o banco HNSWLib em memória a partir dos documentos
        // const vectorStore = await HNSWLib.fromDocuments(selectedDocs, embeddings);
        if (!vectorStore) {
            // CASO 1: Primeira iteração -> CRIA do zero
            console.log("   [Novo] Criando banco inicial...");
            vectorStore = await HNSWLib.fromDocuments(selectedDocs, embeddings);
        } else {
            // CASO 2: Iterações seguintes -> CARREGA o existente e ADICIONA
            console.log("   [Append] Carregando banco existente e adicionando novos...");

            // Carrega o que já foi salvo no disco
            // vectorStore = await HNSWLib.load(VECTOR_DB_PATH, embeddings);

            // Adiciona o novo lote
            await vectorStore.addDocuments(selectedDocs);
        }

        // Salva numa pasta local chamada 'vetores_db'
        // const directory = path.join(__dirname, "vetores_db");
        await vectorStore.save(VECTOR_DB_PATH);

        console.log(`4. Sucesso! Pagina ${page} salva no vector db`);
        page++;
    }
}
