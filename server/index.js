import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import { Queue } from 'bullmq';

import { GoogleGenAI } from '@google/genai';
import { GoogleGenerativeAIEmbeddings } from '@langchain/google-genai';
import { QdrantVectorStore } from '@langchain/qdrant';

dotenv.config();

// Gemini
const genAI = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// BullMQ Queue
const queue = new Queue('pdf-upload-queue', {
  connection: {
    host: 'localhost',
    port: 6379,
  },
});

// Multer Storage
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, 'uploads/');
  },
  filename: function (req, file, cb) {
    const uniqueSuffix =
      Date.now() + '-' + Math.round(Math.random() * 1e9);

    cb(null, `${uniqueSuffix}-${file.originalname}`);
  },
});

const upload = multer({ storage });

const app = express();

app.use(cors());
app.use(express.json());

// Health Check
app.get('/', (req, res) => {
  return res.json({
    status: 'Server Running Successfully ',
  });
});

// Upload PDF
app.post('/upload/pdf', upload.single('pdf'), async (req, res) => {
  try {
    await queue.add(
      'pdf-ready',
      JSON.stringify({
        filename: req.file.originalname,
        path: req.file.path,
      })
    );

    return res.json({
      success: true,
      message: 'PDF uploaded successfully',
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      message: 'Upload failed',
    });
  }
});

// Chat Endpoint
app.get('/chat', async (req, res) => {
  try {
    const userQuery =
      req.query.message;

    // Embeddings
    const embeddings =
      new GoogleGenerativeAIEmbeddings(
        {
          modelName: 'gemini-embedding-001',
          apiKey: process.env.GEMINI_API_KEY,
        }
      );

    // Connect Existing Qdrant Collection
    const vectorStore =
      await QdrantVectorStore.fromExistingCollection(
        embeddings,
        {
          url: 'http://localhost:6333',
          collectionName: 'langchain-testing',
        }
      );

    // Retriever
    const retriever = vectorStore.asRetriever({
      k: 2,
    });

    const results =
      await retriever._getRelevantDocuments(userQuery);

    // Prompt
    const SYSTEM_PROMPT = `
You are a helpful AI assistant.

Answer the user's question ONLY using the provided context.

If the answer is not present in the context, say:
"I could not find that information in the uploaded documents."

Context:
${JSON.stringify(results)}
`;

    // Gemini Model
    const result = await genAI.models.generateContent({
      model: 'gemini-2.5-flash-lite',
      contents: `${SYSTEM_PROMPT}\n\nQuestion: ${userQuery}`,
    });

    const answer = result.text;

    return res.json({
      success: true,
      answer,
      documents: results,
    });
  } catch (error) {
    console.error(error);

    return res.status(500).json({
      success: false,
      error: error.message,
    });
  }
});

// Start Server
app.listen(8000, () => {
  console.log(' Server running on PORT 8000');
});