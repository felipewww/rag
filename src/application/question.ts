import '../config'
import path from 'path';
import { Ollama } from "@langchain/ollama";
import { OllamaEmbeddings } from "@langchain/ollama";
import { HNSWLib } from "@langchain/community/vectorstores/hnswlib";
import { StringOutputParser } from "@langchain/core/output_parsers";
import { PromptTemplate } from "@langchain/core/prompts";

const run = async () => {
    // 1. Carregar o banco de vetores que já salvamos no disco
    console.log("Carregando banco de dados...");
    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: "http://localhost:11434",
    });

    const vectorStore = await HNSWLib.load('data/vectors-db', embeddings);

    // 2. Configurar o Modelo de Chat (Llama3)
    const llm = new Ollama({
        model: "llama3", // Certifique-se de ter baixado: ollama pull llama3
        temperature: 0,  // 0 = mais focado nos fatos, menos criativo
    });

    // 3. A Pergunta (Simulada por enquanto)
    // Tente fazer uma pergunta sobre aquele JSON de exemplo que vimos antes (Diabetes/Hyperglycemia)
    // const pergunta = "Does admission hyperglycemia affect the success of fibrinolytic therapy?";
    // const pergunta = "Does laparoscopic radical prostatectomy result in shorter hospital stays or better continence compared to the retropubic method?";
    // const pergunta = "Tell me what you know about menopausal symptoms";
    // const pergunta = "Is normal to reach menopausal about 30 years old?";
    const pergunta = "What is the best treatment when a woman stops menstruating?";

    console.log(`\nPergunta: "${pergunta}"\nBuscando contexto...`);

    // 4. Busca por Similaridade (Retrieval)
    // Vamos pegar os 3 documentos mais relevantes
    const results = await vectorStore.similaritySearch(pergunta, 3);

    if (results.length === 0) {
        console.log("Nenhuma informação relevante encontrada no banco.");
        return;
    }

    // Mostra o que ele achou (para você depurar)
    console.log(`\nEncontrei ${results.length} trechos relevantes.`);
    results.forEach((doc, i) => {
        console.log(`   [${i+1}] ID: ${doc.metadata.source} (Score de relevância oculto no HNSW)`);
    });

    // 5. Montagem do Contexto
    // Juntamos os textos encontrados em uma única string
    const contextText = results.map(doc => doc.pageContent).join("\n\n---\n\n");

    // 6. Criação do Prompt
    const promptTemplate = PromptTemplate.fromTemplate(`
    Você é um assistente médico especialista. Responda à pergunta baseando-se APENAS no contexto fornecido abaixo.
    Se a resposta não estiver no contexto, diga "Não tenho informações suficientes nesse conjunto de dados" e o motivo pelo qual nao encontrou o contexto.

    CONTEXTO:
    {context}

    PERGUNTA:
    {question}

    RESPOSTA:
    `);
    // const promptTemplate = PromptTemplate.fromTemplate(`
    // Você é um assistente médico especialista. Responda à pergunta.
    //
    // PERGUNTA:
    // {question}
    //
    // RESPOSTA:
    // `);

    // 7. Geração da Resposta (Chain simples)
    const formattedPrompt = await promptTemplate.format({
        context: contextText,
        question: pergunta
    });

    console.log('\n la pergunta.....'.yellow.bold);
    console.log(contextText);
    console.log(formattedPrompt);

    console.log("\nGerando resposta com Llama3...");
    const stream = await llm.stream(formattedPrompt);

    // Imprime a resposta conforme ela chega (efeito digitação)
    process.stdout.write("\nRESPOSTA DO BOT:\n");
    for await (const chunk of stream) {
        process.stdout.write(chunk);
    }
    console.log("\n\nFim.");
};

run().catch(console.error);
