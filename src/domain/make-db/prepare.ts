import * as fs from "node:fs";

// Estrutura do seu JSON original
interface RawDataEntry {
    QUESTION: string;
    CONTEXTS: string[];
    LABELS?: string[];
    MESHES?: string[];
    LONG_ANSWER?: string;
    final_decision?: string;
}

interface RawJson {
    [id: string]: RawDataEntry;
}

// Estrutura limpa que vamos usar no RAG
interface DocumentRAG {
    id: string;
    pageContent: string; // O texto principal que será vetorizado
    metadata: {
        source: string;
        question: string;
        keywords: string[];
        final_decision?: string;
    }
}

export const prepare = () => {
    try {
        const filePath = 'data/ori_pqau.json'

        const rawContent = fs.readFileSync(filePath, 'utf-8');
        const data: RawJson = JSON.parse(rawContent);

        const documentos: DocumentRAG[] = [];

        for (const [id, entry] of Object.entries(data)) {

            let formattedTextParts: string[] = [];

            if (entry.LABELS && entry.LABELS.length === entry.CONTEXTS.length) {
                // Se temos labels para cada parágrafo, usamos elas
                formattedTextParts = entry.CONTEXTS.map((text, index) => {
                    const label = entry.LABELS ? entry.LABELS[index] : '';
                    return `[${label}]: ${text}`;
                });
            } else {
                // Se não bater o tamanho ou não tiver labels, usamos só o texto
                formattedTextParts = entry.CONTEXTS;
            }

            // Juntamos o array de contextos em uma única string, separada por quebra de linha
            const fullText = formattedTextParts.join('\n\n');

            const doc: DocumentRAG = {
                id: id,
                pageContent: fullText,
                metadata: {
                    // question: entry.QUESTION
                    source: id,
                    question: entry.QUESTION,
                    keywords: entry.MESHES || [],
                    final_decision: entry.final_decision
                }
            };

            documentos.push(doc);
        }
        
        console.log(`\nSucesso! Processados ${documentos.length} documentos.`);
        console.log('-'.repeat(40));
        console.log('Exemplo do primeiro item formatado:');
        console.log(JSON.stringify(documentos[0], null, 2));

        return documentos

    } catch (error) {
        console.error('Erro ao processar:', error);
    }
};
