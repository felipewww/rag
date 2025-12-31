import { Ollama } from "@langchain/ollama";
import { PromptTemplate } from "@langchain/core/prompts";
import {LogLoading} from "@/utils/log-loading";
import {QdrantConnection} from "@/data/qdrant-connection";

export class Question {
    private qdrantConnection: QdrantConnection;
    private loader = new LogLoading()

    private llm = new Ollama({
        model: "llama3",
        temperature: 0,  // 0 = mais focado nos fatos, menos criativo
    });

    async execute() {
        this.loader.show();

        const originalQuestion = this.getQuestion();

        if (!this.qdrantConnection) {
            this.qdrantConnection = new QdrantConnection()
            await this.qdrantConnection.init()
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

    private getQuestion() {
        const args = process.argv.slice(2);

        if (args.length === 0) {
            console.error("ERRO: Você precisa passar a pergunta como argumento.");
            console.error("Exemplo: npm run q -- \"Qual o tratamento para XYZ?\"");
            process.exit(1);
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
            results.push(...await this.qdrantConnection.vectorStore.similaritySearch(q, 4));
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
