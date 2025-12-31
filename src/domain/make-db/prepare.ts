// import fs from 'fs';
import path from 'path';
import * as fs from "node:fs";

// --- DEFINIÇÃO DOS TIPOS (Interfaces) ---

// Estrutura do seu JSON original
interface RawDataEntry {
    QUESTION: string;
    CONTEXTS: string[];
    LABELS?: string[]; // Pode ser opcional em alguns datasets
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
        keywords: string[]; // Aqui entram os MESHES
        final_decision?: string;
    }
}

// --- LÓGICA DE PREPARAÇÃO ---

export const prepare = () => {
    try {
        const filePath = 'data/ori_pqau.json'

        console.log('Lendo arquivo JSON...');
        // Lê o arquivo todo para a memória (cuidado se for maior que 1GB/2GB)
        const rawContent = fs.readFileSync(filePath, 'utf-8');
        const data: RawJson = JSON.parse(rawContent);

        const documentos: DocumentRAG[] = [];

        console.log('Processando entradas...');

        // Itera sobre as chaves (IDs) do objeto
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
                    // source: id, // Usamos o ID como referência de fonte
                    // question: entry.QUESTION
                    source: id,
                    question: entry.QUESTION,
                    // keywords: (entry.MESHES || []).join(", "), // Vetores preferem strings simples em metadados as vezes
                    keywords: entry.MESHES || [],
                    final_decision: entry.final_decision
                }
            };

            documentos.push(doc);

            // if (documentos.length === 10) {
            //     break;
            // }
        }

        // --- VERIFICAÇÃO ---
        console.log(`\nSucesso! Processados ${documentos.length} documentos.`);
        console.log('-'.repeat(40));
        console.log('Exemplo do primeiro item formatado:');
        console.log(JSON.stringify(documentos[0], null, 2));
        // console.log(JSON.stringify(documentos[1], null, 2));
        // console.log(JSON.stringify(documentos[2], null, 2));

        return documentos

    } catch (error) {
        console.error('Erro ao processar:', error);
    }
};
