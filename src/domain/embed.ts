import {prepare} from "@/domain/prepare";
import {OllamaEmbeddings} from "@langchain/ollama";
import {HNSWLib} from "@langchain/community/vectorstores/hnswlib";

export async function embed() {
    console.log("1. Carregando e preparando dados...");
    const docs = prepare();
    console.log(`   -> ${docs.length} documentos preparados.`);

    console.log("2. Inicializando modelo de Embeddings (Ollama)...");
    // Esse é o cara que transforma texto em numeros
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text", // O modelo que baixamos
        baseUrl: "http://localhost:11434", // Porta padrão do Ollama
    });

    console.log("3. Criando Vetores e Salvando no Disco...");
    console.log("   (Isso pode demorar um pouco dependendo da sua máquina)...");

    // Cria o banco HNSWLib em memória a partir dos documentos
    const vectorStore = await HNSWLib.fromDocuments(docs, embeddings);

    // Salva numa pasta local chamada 'vetores_db'
    // const directory = path.join(__dirname, "vetores_db");
    await vectorStore.save('data/vectors-db');

    console.log("4. Sucesso! Banco de vetores salvo em:");
}
