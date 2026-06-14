import { Worker, Job } from 'bullmq';
// import { OpenAIEmbeddings } from "@langchain/openai";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";

import { QdrantVectorStore } from "@langchain/qdrant";
import { QdrantClient } from "@qdrant/js-client-rest";
import { Document } from "@langchain/core/documents";
import { PDFLoader } from "@langchain/community/document_loaders/fs/pdf";
import { CharacterTextSplitter } from "@langchain/textsplitters";
// import { APIKeys } from '@clerk/nextjs';


const worker = new Worker('pdf-upload-queue', 
    async (job) => {
        console.log('Job:', job.data);
        const data = JSON.parse(job.data);
        // Path : data.path
        //read the pdf from path,
        //chunk the pdf into smaller pieces,
        // call the openai embedding api to get the embeddings for each chunk,

        // Load the PDF document
        const loader = new PDFLoader(data.path);
        const docs = await loader.load();
        console.log('PDF loaded:', docs);
        

        const client = new QdrantClient({ url: 'http://localhost:6333' });
        
        console.log('Qdrant client initialized:', client);
        
        
        const embeddings = new GoogleGenerativeAIEmbeddings({
            modelName: "gemini-embedding-001",
            apiKey: process.env.GEMINI_API_KEY,
        });
        console.log('Embeddings initialized:', embeddings);
        
        try {
            const vectorStore = await QdrantVectorStore.fromDocuments(docs, embeddings, {
            url: 'http://localhost:6333',
            collectionName: 'langchain-testing',
        });

        } catch (error) {
            console.error('Error initializing vector store:', error);
        }
        
        console.log('Vector store initialized:', vectorStore);
        await vectorStore.addDocuments(docs);
        console.log('All docs added to the vector store');



    },
    
    
    {concurrency: 100, 
        connection: {
        host: 'localhost',
        port: 6379,
    },
}
);
