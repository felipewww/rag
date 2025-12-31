import '../config'
import { Ollama } from "@langchain/ollama";
import { OllamaEmbeddings } from "@langchain/ollama";
import { HNSWLib } from "@langchain/community/vectorstores/hnswlib";
import { PromptTemplate } from "@langchain/core/prompts";

let loading = true;
let stepText = 'Iniciando'

const question = async () => {
    logWait();

    const embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: "http://localhost:11434",
    });

    const vectorStore = await HNSWLib.load('data/vectors-db', embeddings);

    const llm = new Ollama({
        model: "llama3",
        temperature: 0,  // 0 = mais focado nos fatos, menos criativo
    });

    // 3. A Pergunta (Simulada por enquanto)
    // Tente fazer uma pergunta sobre aquele JSON de exemplo que vimos antes (Diabetes/Hyperglycemia)
    // const pergunta = "Does admission hyperglycemia affect the success of fibrinolytic therapy?";
    // const pergunta = "Does laparoscopic radical prostatectomy result in shorter hospital stays or better continence compared to the retropubic method?";
    // const pergunta = "Tell me what you know about menopausal symptoms";
    // const pergunta = "Is normal to reach menopausal about 30 years old?";
    // const pergunta = "What is the best treatment when a woman stops menstruating?";
    // const pergunta = "How food can be helpful for health?";
    const pergunta = "Whats the best car for someone buy first?";

    // console.log(`\nPergunta: "${pergunta}"\nBuscando contexto...`);
    stepText = 'Buscando contexto';

    // 4. Busca por Similaridade (Retrieval)
    // Vamos pegar os 3 documentos mais relevantes
    // const results = await vectorStore.similaritySearch(pergunta, 3);
    const rewritePrompt = `
        Reescreva a pergunta em 3 variações para busca em base vetorial.
        Não responda a pergunta. Só gere as 3 queries.
        
        Pergunta: ${pergunta}
        
        Saída (uma por linha):
    `;

    stepText = 'Reescrevendo a pergunta';
    const rewrites = await llm.invoke(rewritePrompt);

    // console.log('\nrewrites'.red.bold)
    // console.log(rewrites)

    const queries = rewrites.split("\n").map(s => s.trim()).filter(Boolean).slice(0,3);

    let results: any[] = [];
    for (const q of queries) {
        results.push(...await vectorStore.similaritySearch(q, 4));
    }

    if (results.length === 0) {
        console.log("Nenhuma informação relevante encontrada no banco.".red.bold);
        return;
    }

    // Mostra o que ele achou (para você depurar)
    // console.log(`\n${results.length} trechos relevantes.`.yellow.bold);
    stepText = `${results.length} trechos relevantes encontrados.`
    // results.forEach((doc, i) => {
    //     console.log(`   [${i+1}] ID: ${doc.metadata.source}`);
    // });

    // console.log('\n')
    // logWait();
    // Concatenar os textos encontrados em uma única string
    const contextText = results.map(doc => doc.pageContent).join("\n\n---\n\n");

    const promptTemplate = PromptTemplate.fromTemplate(`
        Você é um assistente de revisão de literatura médica. Use SOMENTE o contexto.
        
        Regras:
        - Se o contexto não contiver uma resposta direta, diga: "Não encontrei evidência suficiente neste conjunto de dados." e o motivo pelo qual nao encontrou o contexto.
        - NÃO prescreva tratamento. Apenas resuma o que os trechos dizem.
        - Cite trechos pelo número (Trecho 1, Trecho 2...).
        
        CONTEXTO:
        {context}
        
        PERGUNTA:
        {question}
        
        RESPOSTA (com citações):
    `);

    // logWait();

    stepText = `Gerando resposta`
    // 7. Geração da Resposta (Chain simples)
    const formattedPrompt = await promptTemplate.format({
        context: contextText,
        question: pergunta
    });

    // console.log('\n la pergunta.....'.yellow.bold);
    // console.log(contextText);
    // console.log(formattedPrompt);

    // console.log("\nGerando resposta com Llama3...");
    const stream = await llm.stream(formattedPrompt);

    loading = false;

    // Imprime a resposta conforme ela chega (efeito digitação)
    console.log("\nResposta:".green.bold);
    for await (const chunk of stream) {
        process.stdout.write(chunk);
    }
};

let i = 0;
const frames = [
    '⠋',
    '⠙',
    '⠹',
    '⠸',
    '⠼',
    '⠴',
    '⠦',
    '⠧',
    '⠇',
    '⠏',
];

function logWait() {
    process.stdout.clearLine(0);
    process.stdout.cursorTo(0);
    if (loading) {
        // process.stdout.write('Pensando ' + frames[i++ % frames.length]);
        // process.stdout.write('\r' + frames[i++ % frames.length] + ' Processando...');
        process.stdout.write('\r' + frames[i++ % frames.length] + ' ' + stepText);
        setTimeout(() => {
            logWait();
        }, 100)
    }
}

question().catch(console.error);
