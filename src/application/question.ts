import '../config'
import { Ollama } from "@langchain/ollama";
import { OllamaEmbeddings } from "@langchain/ollama";
import { PromptTemplate } from "@langchain/core/prompts";
import {QdrantVectorStore} from "@langchain/qdrant";
import {LogLoading} from "@/utils/log-loading";

export class Question {
    private vectorStore: QdrantVectorStore;

    private loader = new LogLoading()

    private embeddings = new OllamaEmbeddings({
        model: "nomic-embed-text",
        baseUrl: "http://localhost:11434",
    });

    private llm = new Ollama({
        model: "llama3",
        temperature: 0,  // 0 = mais focado nos fatos, menos criativo
    });

    async execute() {
        this.loader.show();

        const originalQuestion = this.getQuestion();

        if (!this.vectorStore) {
            await this.init();
        }

        this.loader.stepText = 'Improving question...'
        const refactoredQuestions = await this.rewriteQuestion(originalQuestion);
        this.loader.stepText = 'Searching contexts...'
        const context = await this.search(refactoredQuestions);

        const prompt = await this.formatPrompt(
            context,
            originalQuestion,
        )

        this.loader.stepText = 'Asking to AI...'
        
        await this.answer(prompt);
    }

    private async init() {
        this.vectorStore = await QdrantVectorStore.fromExistingCollection(this.embeddings, {
            url: "http://localhost:6333",
            collectionName: "meus_documentos_medicos",
        });
    }

    private getQuestion() {
        // --- LÓGICA DE RECEBER PARÂMETROS ---
        const args = process.argv.slice(2); // Pega todos os argumentos após o nome do script

        // Verificamos se o usuário passou a pergunta
        if (args.length === 0) {
            console.error("ERRO: Você precisa passar a pergunta como argumento.");
            console.error("Exemplo: npm run q -- \"Qual o tratamento para XYZ?\"");
            process.exit(1); // Sai do programa com código de erro
        }

        const question = args.join(' '); // Junta todos os argumentos caso a pergunta tenha espaços

        return question
    }

    private async rewriteQuestion(originalQuestion: string) {
        const rewritePrompt = `
            Reescreva a pergunta em 3 variações para busca em base vetorial.
            Não responda a pergunta. Só gere as 3 queries.
            
            Pergunta: ${originalQuestion}
            
            Saída (uma por linha):
        `;

        const rewrites = await this.llm.invoke(rewritePrompt);

        const queries = rewrites.split("\n").map(s => s.trim()).filter(Boolean).slice(0,3);

        return queries;
    }

    private async search(refactoredQuestions: string[]) {
        let results: any[] = [];
        for (const q of refactoredQuestions) {
            results.push(...await this.vectorStore.similaritySearch(q, 4));
        }

        if (results.length === 0) {
            console.log("Nenhuma informação relevante encontrada no banco.".red.bold);
            return;
        }

        // Concatenar os textos encontrados em uma única string
        const context = results.map(doc => doc.pageContent).join("\n\n---\n\n");

        return context
    }

    private async formatPrompt(
        context: string,
        question: string,
    ) {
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

        const formattedPrompt = await promptTemplate.format({
            context,
            question
        });

        return formattedPrompt;
    }

    private async answer(formattedPrompt: string) {
        const stream = await this.llm.stream(formattedPrompt);

        this.loader.end();

        console.log("\nResposta:".green.bold);
        for await (const chunk of stream) {
            process.stdout.write(chunk);
        }
    }
}

new Question()
    .execute()
    .catch(console.error);
